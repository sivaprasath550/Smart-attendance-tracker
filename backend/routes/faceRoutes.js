const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const Student = require('../models/Student');
const axios = require('axios');

const PYTHON_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';

// POST /api/face/register  — student registers their own face images
router.post('/register', protect, authorize('student'), asyncHandler(async (req, res) => {
  const { images } = req.body; // array of base64 strings

  if (!images || !Array.isArray(images) || images.length < 3) {
    return sendError(res, { statusCode: 400, message: 'Please provide at least 3 face photos' });
  }

  const student = await Student.findOne({ user: req.user._id });
  if (!student) return sendError(res, { statusCode: 404, message: 'Student profile not found' });

  // Send images to Python service for storage + validation
  let pyRes;
  try {
    pyRes = await axios.post(`${PYTHON_URL}/face/register`, {
      studentId: student._id.toString(),
      images,
    }, { timeout: 30000 });
  } catch (pyErr) {
    const msg = pyErr.response?.data?.message || 'Face service unavailable';
    return sendError(res, { statusCode: 502, message: msg });
  }

  if (!pyRes.data.success) {
    return sendError(res, { statusCode: 400, message: pyRes.data.message || 'Face registration failed' });
  }

  // Mark student as face-registered (works in both real and demo mode)
  await Student.findByIdAndUpdate(student._id, { faceRegistered: true });

  // Trigger training in background (non-blocking)
  axios.post(`${PYTHON_URL}/face/train`).catch(() => {});

  sendSuccess(res, { message: 'Face registered successfully! You can now use face attendance.' });
}));

// GET /api/face/status  — check if current student has registered face
router.get('/status', protect, authorize('student'), asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id }).select('faceRegistered');
  if (!student) return sendError(res, { statusCode: 404, message: 'Student not found' });
  sendSuccess(res, { data: { faceRegistered: student.faceRegistered } });
}));

// POST /api/face/train  — admin/faculty retrain model manually
router.post('/train', protect, authorize('admin', 'faculty'), asyncHandler(async (req, res) => {
  try {
    const pyRes = await axios.post(`${PYTHON_URL}/face/train`, {}, { timeout: 60000 });
    sendSuccess(res, { message: 'Model trained successfully', data: pyRes.data });
  } catch (pyErr) {
    const msg = pyErr.response?.data?.message || 'Training failed';
    return sendError(res, { statusCode: 502, message: msg });
  }
}));

module.exports = router;
