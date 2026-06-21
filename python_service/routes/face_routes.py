"""
Face recognition API routes — uses OpenCV LBPH (no dlib/VS Build Tools needed).
"""

import os
import logging
import cv2
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename

from utils.face_utils import (
    decode_base64_image,
    generate_face_encoding,
    train_model,
    recognize_face,
    KNOWN_FACES_DIR,
    _cascade,
)

logger = logging.getLogger(__name__)
face_bp = Blueprint("face", __name__)

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}


def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def _save_face_from_frame(frame, save_path: str) -> bool:
    """Detect face in frame and save the full image. Returns True if a face was found."""
    import numpy as np
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = _cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60))
    if len(faces) == 0:
        return False
    cv2.imwrite(save_path, frame)
    return True


# ─── POST /face/register ─────────────────────────────────────────────────────
@face_bp.route("/register", methods=["POST"])
def register_face():
    """
    Register face images for a student.
    Accepts JSON: { studentId, images: ["data:image/jpeg;base64,...", ...] }
    OR multipart form: studentId + image files
    """
    if request.is_json:
        data = request.get_json(silent=True) or {}
        student_id = data.get("studentId")
        b64_images = data.get("images", [])

        if not student_id:
            return jsonify({"success": False, "message": "studentId is required"}), 400
        if not b64_images:
            return jsonify({"success": False, "message": "No images provided"}), 400

        student_dir = os.path.join(KNOWN_FACES_DIR, student_id)
        os.makedirs(student_dir, exist_ok=True)

        saved_paths, errors = [], []

        for idx, b64 in enumerate(b64_images):
            frame = decode_base64_image(b64)
            if frame is None:
                errors.append(f"Image {idx+1}: could not decode")
                continue

            save_path = os.path.join(student_dir, f"{student_id}_{idx}.jpg")
            if _save_face_from_frame(frame, save_path):
                # Verify face can be extracted for training
                if generate_face_encoding(save_path) is not None:
                    saved_paths.append(save_path)
                else:
                    os.remove(save_path)
                    errors.append(f"Image {idx+1}: face too unclear for recognition")
            else:
                errors.append(f"Image {idx+1}: no face detected — ensure good lighting and look at camera")

    else:
        # Multipart form upload
        student_id = request.form.get("studentId")
        if not student_id:
            return jsonify({"success": False, "message": "studentId is required"}), 400
        if "images" not in request.files:
            return jsonify({"success": False, "message": "No images provided"}), 400

        files = request.files.getlist("images")
        student_dir = os.path.join(KNOWN_FACES_DIR, student_id)
        os.makedirs(student_dir, exist_ok=True)
        saved_paths, errors = [], []

        for file in files:
            if not allowed_file(file.filename):
                errors.append(f"{file.filename}: unsupported format")
                continue
            filename = secure_filename(f"{student_id}_{len(saved_paths)}.jpg")
            save_path = os.path.join(student_dir, filename)
            file.save(save_path)
            if generate_face_encoding(save_path) is not None:
                saved_paths.append(save_path)
            else:
                os.remove(save_path)
                errors.append(f"{file.filename}: no face detected")

    if not saved_paths:
        return jsonify({
            "success": False,
            "message": "No valid face images saved. " + (errors[0] if errors else "Ensure your face is clearly visible."),
            "errors": errors,
        }), 400

    return jsonify({
        "success": True,
        "message": f"{len(saved_paths)} face image(s) registered successfully",
        "savedCount": len(saved_paths),
        "errors": errors,
    })


# ─── POST /face/train ────────────────────────────────────────────────────────
@face_bp.route("/train", methods=["POST"])
def train():
    """
    Train the LBPH model from all registered face images.
    Call this after registering new students.
    """
    if not os.path.exists(KNOWN_FACES_DIR):
        return jsonify({"success": False, "message": "No registered faces found"}), 400

    student_face_map = {}
    for student_id in os.listdir(KNOWN_FACES_DIR):
        student_dir = os.path.join(KNOWN_FACES_DIR, student_id)
        if not os.path.isdir(student_dir):
            continue
        images = [
            os.path.join(student_dir, f)
            for f in os.listdir(student_dir)
            if f.lower().endswith((".jpg", ".jpeg", ".png"))
        ]
        if images:
            student_face_map[student_id] = images

    if not student_face_map:
        return jsonify({"success": False, "message": "No registered faces found — register students first"}), 400

    try:
        sample_counts = train_model(student_face_map)
        if not sample_counts:
            return jsonify({"success": False, "message": "Training failed — no valid face images found"}), 400

        return jsonify({
            "success": True,
            "message": f"Model trained for {len(sample_counts)} student(s)",
            "studentCount": len(sample_counts),
            "sampleCounts": sample_counts,
        })
    except Exception as e:
        logger.error(f"Training failed: {e}")
        return jsonify({"success": False, "message": str(e)}), 500


# ─── POST /face/recognize ────────────────────────────────────────────────────
@face_bp.route("/recognize", methods=["POST"])
def recognize():
    """
    Recognize a face from a base64-encoded webcam frame.
    Body: { "imageData": "data:image/jpeg;base64,..." }
    """
    data = request.get_json(silent=True)
    if not data or "imageData" not in data:
        return jsonify({"success": False, "message": "imageData is required"}), 400

    frame = decode_base64_image(data["imageData"])
    if frame is None:
        return jsonify({"success": False, "message": "Could not decode image"}), 400

    result = recognize_face(frame)
    return jsonify({"success": True, **result})


# ─── GET /face/status ────────────────────────────────────────────────────────
@face_bp.route("/status", methods=["GET"])
def status():
    from utils.face_utils import MODEL_PATH
    model_exists = os.path.exists(MODEL_PATH)

    registered_students = 0
    if os.path.exists(KNOWN_FACES_DIR):
        registered_students = len([
            d for d in os.listdir(KNOWN_FACES_DIR)
            if os.path.isdir(os.path.join(KNOWN_FACES_DIR, d))
        ])

    return jsonify({
        "success": True,
        "status": "ok",
        "engine": "OpenCV LBPH",
        "modelTrained": model_exists,
        "registeredStudents": registered_students,
    })
