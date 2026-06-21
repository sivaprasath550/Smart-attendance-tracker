const Faculty = require('../models/Faculty');
const AttendanceSession = require('../models/AttendanceSession');
const { sendError } = require('./apiResponse');

async function getFacultyForUser(userId) {
  return Faculty.findOne({ user: userId });
}

async function getOwnedSession(sessionId, user, res) {
  const session = await AttendanceSession.findById(sessionId);
  if (!session) {
    sendError(res, { statusCode: 404, message: 'Session not found' });
    return null;
  }

  if (user.role === 'admin') return session;

  const faculty = await getFacultyForUser(user._id);
  if (!faculty || !session.faculty.equals(faculty._id)) {
    sendError(res, { statusCode: 403, message: 'You are not authorized to manage this session' });
    return null;
  }

  return session;
}

module.exports = { getFacultyForUser, getOwnedSession };
