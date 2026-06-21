"""
Face recognition using OpenCV LBPH (Local Binary Pattern Histogram).
Works on Windows without VS C++ Build Tools — no dlib/compilation required.
"""

import os
import base64
import logging
import pickle
import numpy as np
import cv2

logger = logging.getLogger(__name__)

FACE_RECOGNITION_AVAILABLE = True  # Always available — pure OpenCV

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../models/lbph_model.xml")
LABELS_PATH = os.path.join(os.path.dirname(__file__), "../models/label_map.pkl")
KNOWN_FACES_DIR = os.path.join(os.path.dirname(__file__), "../known_faces")

# Confidence threshold: LBPH confidence is a distance — lower = better match.
# Values below this threshold are considered a match.
CONFIDENCE_THRESHOLD = 70

# Haar cascade for face detection (ships with OpenCV)
_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")

# In-memory cache of the trained recognizer
_recognizer = None
_label_map = None  # int label → studentId string


def _detect_face(gray_img):
    """Detect the largest face in a grayscale image. Returns the face ROI or None."""
    faces = _cascade.detectMultiScale(
        gray_img,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(60, 60),
        flags=cv2.CASCADE_SCALE_IMAGE,
    )
    if len(faces) == 0:
        return None, None
    # Use the largest detected face
    x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
    face_roi = gray_img[y : y + h, x : x + w]
    face_roi = cv2.resize(face_roi, (100, 100))
    return face_roi, (x, y, w, h)


def decode_base64_image(image_data: str):
    """Decode a base64-encoded webcam frame into an OpenCV BGR array."""
    try:
        if "," in image_data:
            image_data = image_data.split(",", 1)[1]
        img_bytes = base64.b64decode(image_data)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        logger.error(f"Failed to decode image: {e}")
        return None


def generate_face_encoding(image_path: str):
    """
    Load an image and return the normalised face ROI (100×100 grayscale).
    Returns None if no face is detected.
    """
    try:
        img = cv2.imread(image_path)
        if img is None:
            return None
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        face_roi, _ = _detect_face(gray)
        if face_roi is None:
            logger.warning(f"No face detected in {image_path}")
            return None
        return face_roi.tolist()
    except Exception as e:
        logger.error(f"Error processing {image_path}: {e}")
        return None


def train_model(student_face_map: dict) -> dict:
    """
    Build and persist the LBPH model from registered face images.
    student_face_map: { studentId: [image_paths] }
    Returns a dict of how many samples were used per student.
    """
    global _recognizer, _label_map

    faces, labels, label_map, sample_counts = [], [], {}, {}
    next_label = 0

    for student_id, image_paths in student_face_map.items():
        if student_id not in label_map:
            label_map[student_id] = next_label
            next_label += 1

        label = label_map[student_id]
        count = 0
        for img_path in image_paths:
            if not os.path.exists(img_path):
                continue
            encoding = generate_face_encoding(img_path)
            if encoding is not None:
                faces.append(np.array(encoding, dtype=np.uint8))
                labels.append(label)
                count += 1

        if count:
            sample_counts[student_id] = count

    if not faces:
        logger.warning("No valid face samples found for training")
        return {}

    recognizer = cv2.face.LBPHFaceRecognizer_create(
        radius=1, neighbors=8, grid_x=8, grid_y=8
    )
    recognizer.train(faces, np.array(labels))

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    recognizer.save(MODEL_PATH)

    # Save label map (int → studentId)
    reverse_map = {v: k for k, v in label_map.items()}
    with open(LABELS_PATH, "wb") as f:
        pickle.dump(reverse_map, f)

    # Update in-memory cache
    _recognizer = recognizer
    _label_map = reverse_map

    logger.info(f"LBPH model trained: {len(sample_counts)} students, {len(faces)} total samples")
    return sample_counts


def load_model():
    """Load and cache the trained LBPH model and label map."""
    global _recognizer, _label_map

    if _recognizer is not None:
        return _recognizer, _label_map

    if not os.path.exists(MODEL_PATH) or not os.path.exists(LABELS_PATH):
        return None, None

    try:
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        recognizer.read(MODEL_PATH)
        with open(LABELS_PATH, "rb") as f:
            label_map = pickle.load(f)
        _recognizer = recognizer
        _label_map = label_map
        logger.info(f"LBPH model loaded: {len(label_map)} students")
        return recognizer, label_map
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        return None, None


def recognize_face(frame) -> dict:
    """
    Recognize a face in the given BGR frame using the trained LBPH model.
    Returns: { recognized, studentId, confidence, faceCount, message }
    """
    recognizer, label_map = load_model()

    if recognizer is None or label_map is None:
        return {
            "recognized": False,
            "studentId": None,
            "confidence": None,
            "faceCount": 0,
            "message": "Model not trained — register student faces first then train",
        }

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    # Detect all faces to report count
    all_faces = _cascade.detectMultiScale(
        gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60)
    )
    face_count = len(all_faces)

    if face_count == 0:
        return {
            "recognized": False,
            "studentId": None,
            "confidence": None,
            "faceCount": 0,
            "message": "No face detected — look directly at the camera",
        }

    if face_count > 1:
        return {
            "recognized": False,
            "studentId": None,
            "confidence": None,
            "faceCount": face_count,
            "message": f"Multiple faces detected ({face_count}) — one person at a time",
        }

    face_roi, _ = _detect_face(gray)
    if face_roi is None:
        return {
            "recognized": False,
            "studentId": None,
            "confidence": None,
            "faceCount": 1,
            "message": "Could not extract face region",
        }

    label, raw_confidence = recognizer.predict(face_roi)

    # LBPH confidence is a distance (0 = perfect, higher = worse)
    # Convert to a 0–1 percentage score
    confidence_pct = round(max(0.0, 1.0 - raw_confidence / 100.0), 4)

    if raw_confidence <= CONFIDENCE_THRESHOLD:
        student_id = label_map.get(label)
        return {
            "recognized": True,
            "studentId": student_id,
            "confidence": confidence_pct,
            "faceCount": 1,
            "message": f"Recognized with {round(confidence_pct * 100, 1)}% confidence",
        }

    return {
        "recognized": False,
        "studentId": None,
        "confidence": confidence_pct,
        "faceCount": 1,
        "message": f"Face detected but not recognized (confidence too low: {round(raw_confidence, 1)})",
    }
