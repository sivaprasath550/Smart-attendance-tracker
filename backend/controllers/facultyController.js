const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError, paginationMeta } = require('../utils/apiResponse');
const { getOwnedSession } = require('../utils/facultySessionAuth');
const Faculty = require('../models/Faculty');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const { recalculateAndAlert } = require('../services/attendanceService');

// ─── @GET /api/faculty/dashboard ────────────────────────────────────────────
exports.getDashboard = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findOne({ user: req.user._id })
    .populate('subjects', 'name code')
    .populate('classes', 'name department year section');

  if (!faculty) return sendError(res, { statusCode: 404, message: 'Faculty profile not found' });

  // Count today's sessions
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todaySessions = await AttendanceSession.countDocuments({
    faculty: faculty._id,
    date: { $gte: today, $lt: tomorrow },
  });

  const totalSessions = await AttendanceSession.countDocuments({ faculty: faculty._id });

  sendSuccess(res, {
    data: { faculty, todaySessions, totalSessions },
  });
});

// ─── @POST /api/faculty/session ─────────────────────────────────────────────
exports.createSession = asyncHandler(async (req, res) => {
  const { subject, class: classId, date, attendanceMethod, notes } = req.body;

  const faculty = await Faculty.findOne({ user: req.user._id });
  if (!faculty) return sendError(res, { statusCode: 404, message: 'Faculty profile not found' });

  const session = await AttendanceSession.create({
    subject,
    class: classId,
    faculty: faculty._id,
    date: new Date(date),
    attendanceMethod: attendanceMethod || 'face',
    status: 'draft',
    notes,
  });

  // Count students in this class for display
  const classData = await Class.findById(classId).populate('students');
  if (classData) {
    session.totalStudents = classData.students.length;
    await session.save();
  }

  await session.populate([
    { path: 'subject', select: 'name code' },
    { path: 'class', select: 'name department year section' },
  ]);

  sendSuccess(res, { statusCode: 201, message: 'Session created', data: session });
});

// ─── @PUT /api/faculty/session/:id/start ────────────────────────────────────
exports.startSession = asyncHandler(async (req, res) => {
  const session = await getOwnedSession(req.params.id, req.user, res);
  if (!session) return;

  session.status = 'active';
  session.startTime = new Date();
  await session.save();

  sendSuccess(res, { message: 'Session started', data: session });
});

// ─── @PUT /api/faculty/session/:id/stop ─────────────────────────────────────
exports.stopSession = asyncHandler(async (req, res) => {
  const session = await getOwnedSession(req.params.id, req.user, res);
  if (!session) return;

  // Mark all un-recorded students as absent
  const classData = await Class.findById(session.class).populate('students');
  const markedStudentIds = await Attendance.distinct('student', { session: session._id });

  const absentRecords = classData.students
    .filter((s) => !markedStudentIds.some((id) => id.equals(s._id)))
    .map((s) => ({
      session: session._id,
      student: s._id,
      subject: session.subject,
      class: session.class,
      date: session.date,
      status: 'absent',
      markedBy: 'manual',
      markedAt: new Date(),
    }));

  if (absentRecords.length > 0) {
    await Attendance.insertMany(absentRecords, { ordered: false });
  }

  // Update session stats
  const presentCount = await Attendance.countDocuments({ session: session._id, status: 'present' });
  session.status = 'completed';
  session.endTime = new Date();
  session.presentCount = presentCount;
  session.absentCount = session.totalStudents - presentCount;
  await session.save();

  // Recalculate attendance for all students in the class (async, non-blocking)
  classData.students.forEach((s) => {
    recalculateAndAlert(s._id).catch(console.error);
  });

  sendSuccess(res, { message: 'Session completed', data: session });
});

// ─── @GET /api/faculty/sessions ─────────────────────────────────────────────
exports.getSessions = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findOne({ user: req.user._id });
  if (!faculty) return sendError(res, { statusCode: 404, message: 'Faculty profile not found' });

  const { page = 1, limit = 10, status, subject, startDate, endDate } = req.query;
  const filter = { faculty: faculty._id };

  if (status) filter.status = status;
  if (subject) filter.subject = subject;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  const total = await AttendanceSession.countDocuments(filter);
  const sessions = await AttendanceSession.find(filter)
    .populate('subject', 'name code')
    .populate('class', 'name department year section')
    .sort({ date: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  sendSuccess(res, { data: sessions, pagination: paginationMeta(total, page, limit) });
});

// ─── @GET /api/faculty/session/:id/records ──────────────────────────────────
exports.getSessionRecords = asyncHandler(async (req, res) => {
  const session = await getOwnedSession(req.params.id, req.user, res);
  if (!session) return;

  const records = await Attendance.find({ session: req.params.id })
    .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
    .sort({ markedAt: 1 });

  await session.populate([
    { path: 'subject', select: 'name code' },
    { path: 'class', select: 'name department year section' },
  ]);

  sendSuccess(res, { data: { session, records } });
});

// ─── @PUT /api/faculty/attendance/:id ───────────────────────────────────────
// Manually correct a student's attendance status
exports.updateAttendance = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const record = await Attendance.findByIdAndUpdate(
    req.params.id,
    { status, markedBy: 'manual' },
    { new: true, runValidators: true }
  );

  if (!record) return sendError(res, { statusCode: 404, message: 'Attendance record not found' });

  // Recalculate for affected student
  recalculateAndAlert(record.student).catch(console.error);

  sendSuccess(res, { message: 'Attendance updated', data: record });
});

// ─── @GET /api/faculty/students ─────────────────────────────────────────────
exports.searchStudents = asyncHandler(async (req, res) => {
  const { search, department, class: classId, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (department) filter.department = department;
  if (classId) filter.class = classId;

  // Text search on User name/email via lookup
  let students;
  let total;

  if (search) {
    // Find matching users first, then filter students
    const User = require('../models/User');
    const matchingUsers = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ],
      role: 'student',
    }).select('_id');

    filter.$or = [
      { user: { $in: matchingUsers.map((u) => u._id) } },
      { rollNumber: { $regex: search, $options: 'i' } },
    ];
  }

  total = await Student.countDocuments(filter);
  students = await Student.find(filter)
    .populate('user', 'name email profileImage')
    .populate('class', 'name department year section')
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .lean();

  sendSuccess(res, { data: students, pagination: paginationMeta(total, page, limit) });
});

// ─── @GET /api/faculty/subjects ─────────────────────────────────────────────
exports.getMySubjects = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findOne({ user: req.user._id }).populate('subjects');
  if (!faculty) return sendError(res, { statusCode: 404, message: 'Faculty profile not found' });
  sendSuccess(res, { data: faculty.subjects });
});

// ─── @GET /api/faculty/classes ───────────────────────────────────────────────
// Returns all active classes — faculty needs to pick a class when creating a session
exports.getAllClasses = asyncHandler(async (req, res) => {
  const classes = await Class.find({ isActive: true })
    .populate({ path: 'classTeacher', populate: { path: 'user', select: 'name' } })
    .sort({ department: 1, year: 1, section: 1 })
    .lean();
  sendSuccess(res, { data: classes });
});
