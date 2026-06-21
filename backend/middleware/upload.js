const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// ─── Face Image Storage ──────────────────────────────────────────────────────
const faceStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/faces'));
  },
  filename: (req, file, cb) => {
    // Name: studentId_uuid.jpg — prevents collisions and guessable filenames
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${req.params.studentId || 'face'}_${uuidv4()}${ext}`);
  },
});

const faceFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG and PNG images are allowed for face registration'), false);
  }
};

const uploadFace = multer({
  storage: faceStorage,
  fileFilter: faceFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

// ─── Profile Photo Storage ───────────────────────────────────────────────────
const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/faces'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `profile_${req.user.id}_${Date.now()}${ext}`);
  },
});

const uploadProfile = multer({
  storage: profileStorage,
  fileFilter: faceFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB max
});

module.exports = { uploadFace, uploadProfile };
