const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const Student = require('../models/Student');
const { recalculateAndAlert } = require('../services/attendanceService');
const axios = require('axios');

// ─── @POST /api/attendance/face ──────────────────────────────────────────────
// Called by the faculty webcam UI — sends a base64 frame to Python service
exports.markByFace = asyncHandler(async (req, res) => {
  const { sessionId, imageData } = req.body;

  if (!sessionId || !imageData) {
    return sendError(res, { statusCode: 400, message: 'Session ID and image data are required' });
  }

  const session = await AttendanceSession.findById(sessionId);
  if (!session || session.status !== 'active') {
    return sendError(res, { statusCode: 400, message: 'No active session found' });
  }

  // Forward frame to Python face recognition service
  let recognitionResult;
  try {
    const response = await axios.post(
      `${process.env.PYTHON_SERVICE_URL}/face/recognize`,
      { imageData },
      { timeout: 10000 }
    );
    recognitionResult = response.data;
  } catch (err) {
    return sendError(res, {
      statusCode: 503,
      message: 'Face recognition service unavailable — please check Python service',
    });
  }

  if (!recognitionResult.recognized || !recognitionResult.studentId) {
    return sendSuccess(res, {
      message: recognitionResult.message || 'Face not recognized',
      data: { recognized: false },
    });
  }

  const student = await Student.findById(recognitionResult.studentId);
  if (!student) {
    return sendError(res, { statusCode: 404, message: 'Student not found in database' });
  }

  // Prevent duplicate marking in the same session
  const existing = await Attendance.findOne({ session: sessionId, student: student._id });
  if (existing) {
    return sendSuccess(res, {
      message: `${student.rollNumber} already marked as ${existing.status}`,
      data: { recognized: true, alreadyMarked: true, student: student.rollNumber },
    });
  }

  const record = await Attendance.create({
    session: sessionId,
    student: student._id,
    subject: session.subject,
    class: session.class,
    date: session.date,
    status: 'present',
    markedBy: 'face',
    faceConfidence: recognitionResult.confidence,
    markedAt: new Date(),
  });

  // Update session present count
  await AttendanceSession.findByIdAndUpdate(sessionId, { $inc: { presentCount: 1 } });

  // Async recalculate — don't block the response
  recalculateAndAlert(student._id).catch(console.error);

  sendSuccess(res, {
    message: `Attendance marked for ${student.rollNumber}`,
    data: {
      recognized: true,
      alreadyMarked: false,
      student: { rollNumber: student.rollNumber, confidence: recognitionResult.confidence },
      record,
    },
  });
});

// ─── @POST /api/attendance/manual ───────────────────────────────────────────
// Faculty manually marks a student present/absent
exports.markManually = asyncHandler(async (req, res) => {
  const { sessionId, studentId, status } = req.body;

  const session = await AttendanceSession.findById(sessionId);
  if (!session || session.status !== 'active') {
    return sendError(res, { statusCode: 400, message: 'No active session' });
  }

  // Upsert — update if exists, create if not
  const record = await Attendance.findOneAndUpdate(
    { session: sessionId, student: studentId },
    {
      session: sessionId,
      student: studentId,
      subject: session.subject,
      class: session.class,
      date: session.date,
      status,
      markedBy: 'manual',
      markedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  recalculateAndAlert(studentId).catch(console.error);

  sendSuccess(res, { message: `Marked ${status}`, data: record });
});

// ─── @GET /api/attendance/session/:sessionId/status ─────────────────────────
// Live polling — returns who has been marked so far in an active session
exports.getSessionLiveStatus = asyncHandler(async (req, res) => {
  const records = await Attendance.find({ session: req.params.sessionId })
    .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
    .sort({ markedAt: -1 });

  sendSuccess(res, {
    data: {
      presentCount: records.filter((r) => r.status === 'present').length,
      records,
    },
  });
});
