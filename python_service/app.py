"""
Smart Attendance - Python Face Recognition Service
Flask REST API that wraps OpenCV + face_recognition library.
Communicates with the Node.js backend via HTTP.
"""

import os
import logging
from flask import Flask
from flask_cors import CORS

from routes.face_routes import face_bp

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

def create_app():
    app = Flask(__name__)

    allowed_origins = os.environ.get(
        "ALLOWED_ORIGINS",
        "http://localhost:5000,http://localhost:5173",
    ).split(",")

    CORS(app, origins=[origin.strip() for origin in allowed_origins if origin.strip()])

    app.register_blueprint(face_bp, url_prefix="/face")

    @app.route("/health")
    def health():
        return {"status": "ok", "service": "face-recognition", "version": "1.0.0"}

    return app


if __name__ == "__main__":
    PORT = int(os.environ.get("PORT", 8000))
    logger.info(f"Starting face recognition service on port {PORT}")
    app = create_app()
    app.run(host="0.0.0.0", port=PORT, debug=False)
