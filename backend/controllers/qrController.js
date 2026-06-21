const crypto = require('crypto');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { getOwnedSession } = require('../utils/facultySessionAuth');
const QRCode = require('qrcode');
const jwt = require('jsonwebtoken');
const AttendanceSession = require('../models/AttendanceSession');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const { recalculateAndAlert } = require('../services/attendanceService');

const QR_VALIDITY_SECONDS = 30;

function generateShortCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

async function resolveSessionFromScanInput(token) {
  if (!token) return null;

  const trimmed = token.trim();

  // Short code format: SAT:ABCD1234
  if (trimmed.startsWith('SAT:')) {
    const code = trimmed.slice(4);
    return AttendanceSession.findOne({
      'qrCode.code': code,
      status: 'active',
      'qrCode.expiresAt': { $gt: new Date() },
    });
  }

  // Legacy full JWT token
  let decoded;
  try {
    decoded = jwt.verify(trimmed, process.env.JWT_SECRET);
  } catch {
    return null;
  }

  if (decoded.type !== 'qr_attendance') return null;
  return AttendanceSession.findById(decoded.sessionId);
}

// ─── @POST /api/qr/generate ──────────────────────────────────────────────────
exports.generateQR = asyncHandler(async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) return sendError(res, { statusCode: 400, message: 'Session ID is required' });

  const session = await getOwnedSession(sessionId, req.user, res);
  if (!session) return;

  if (session.status !== 'active') {
    return sendError(res, { statusCode: 400, message: 'Session is not active — click Start Attendance first' });
  }

  const code = generateShortCode();
  const token = jwt.sign(
    { sessionId, code, type: 'qr_attendance', iat: Math.floor(Date.now() / 1000) },
    process.env.JWT_SECRET,
    { expiresIn: `${QR_VALIDITY_SECONDS}s` }
  );

  const qrPayload = `SAT:${code}`;
  const imageDataUrl = await QRCode.toDataURL(qrPayload, {
    errorCorrectionLevel: 'M',
    width: 280,
    margin: 2,
    color: { dark: '#1e40af', light: '#ffffff' },
  });

  const expiresAt = new Date(Date.now() + QR_VALIDITY_SECONDS * 1000);

  await AttendanceSession.findByIdAndUpdate(sessionId, {
    'qrCode.token': token,
    'qrCode.code': code,
    'qrCode.expiresAt': expiresAt,
    'qrCode.imageDataUrl': imageDataUrl,
  });

  sendSuccess(res, {
    data: { imageDataUrl, expiresAt, validSeconds: QR_VALIDITY_SECONDS, code },
  });
});

// ─── @POST /api/qr/scan ──────────────────────────────────────────────────────
exports.scanQR = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) return sendError(res, { statusCode: 400, message: 'QR token is required' });

  const trimmed = token.trim();
  const session = await resolveSessionFromScanInput(trimmed);

  if (!session || session.status !== 'active') {
    return sendError(res, { statusCode: 400, message: 'QR code has expired or session is no longer active' });
  }

  // Validate against the latest generated QR
  if (trimmed.startsWith('SAT:')) {
    const code = trimmed.slice(4);
    if (session.qrCode?.code !== code) {
      return sendError(res, { statusCode: 400, message: 'QR code is no longer valid — a newer QR has been generated' });
    }
  } else {
    try {
      const decoded = jwt.verify(trimmed, process.env.JWT_SECRET);
      if (session.qrCode?.token !== trimmed) {
        return sendError(res, { statusCode: 400, message: 'QR code is no longer valid — a newer QR has been generated' });
      }
      if (decoded.type !== 'qr_attendance') {
        return sendError(res, { statusCode: 400, message: 'Invalid QR code type' });
      }
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return sendError(res, { statusCode: 400, message: 'QR code has expired — request a new one from your faculty' });
      }
      return sendError(res, { statusCode: 400, message: 'Invalid QR code' });
    }
  }

  const student = await Student.findOne({ user: req.user._id });
  if (!student) return sendError(res, { statusCode: 404, message: 'Student profile not found' });

  if (!session.class.equals(student.class)) {
    return sendError(res, { statusCode: 403, message: 'You are not enrolled in this class' });
  }

  const existing = await Attendance.findOne({ session: session._id, student: student._id });
  if (existing) {
    return sendSuccess(res, {
      message: 'You have already been marked as ' + existing.status,
      data: { alreadyMarked: true },
    });
  }

  try {
    const record = await Attendance.create({
      session: session._id,
      student: student._id,
      subject: session.subject,
      class: session.class,
      date: session.date,
      status: 'present',
      markedBy: 'qr',
      markedAt: new Date(),
    });

    await AttendanceSession.findByIdAndUpdate(session._id, { $inc: { presentCount: 1 } });
    recalculateAndAlert(student._id).catch(console.error);

    sendSuccess(res, { message: 'Attendance marked successfully via QR!', data: record });
  } catch (err) {
    if (err.code === 11000) {
      return sendSuccess(res, {
        message: 'You have already been marked for this session',
        data: { alreadyMarked: true },
      });
    }
    throw err;
  }
});
