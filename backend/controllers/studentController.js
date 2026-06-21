const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError, paginationMeta } = require('../utils/apiResponse');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Subject = require('../models/Subject');

// ─── @GET /api/student/dashboard ────────────────────────────────────────────
exports.getDashboard = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id })
    .populate('class', 'name department year semester section')
    .lean();

  if (!student) return sendError(res, { statusCode: 404, message: 'Student profile not found' });

  // Aggregate attendance stats grouped by subject
  const subjectStats = await Attendance.aggregate([
    { $match: { student: student._id } },
    {
      $group: {
        _id: '$subject',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
      },
    },
    {
      $lookup: { from: 'subjects', localField: '_id', foreignField: '_id', as: 'subject' },
    },
    { $unwind: { path: '$subject', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        subjectName: '$subject.name',
        subjectCode: '$subject.code',
        total: 1,
        present: 1,
        absent: 1,
        percentage: {
          $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1],
        },
      },
    },
  ]);

  // Overall percentage across all subjects
  const totalClasses = subjectStats.reduce((sum, s) => sum + s.total, 0);
  const totalPresent = subjectStats.reduce((sum, s) => sum + s.present, 0);
  const overallPercentage = totalClasses > 0
    ? Math.round((totalPresent / totalClasses) * 100 * 10) / 10
    : 0;

  // Recent attendance (last 10 records)
  const recentAttendance = await Attendance.find({ student: student._id })
    .sort({ date: -1 })
    .limit(10)
    .populate('subject', 'name code')
    .lean();

  // Unread notifications count
  const unreadNotifications = req.user.notifications.filter((n) => !n.isRead).length;

  sendSuccess(res, {
    data: {
      student,
      subjectStats,
      overallPercentage,
      totalClasses,
      totalPresent,
      totalAbsent: totalClasses - totalPresent,
      recentAttendance,
      unreadNotifications,
    },
  });
});

// ─── @GET /api/student/attendance ───────────────────────────────────────────
exports.getAttendanceHistory = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id });
  if (!student) return sendError(res, { statusCode: 404, message: 'Student profile not found' });

  const { page = 1, limit = 20, subject, startDate, endDate, status } = req.query;

  const filter = { student: student._id };
  if (subject) filter.subject = subject;
  if (status) filter.status = status;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  const total = await Attendance.countDocuments(filter);
  const records = await Attendance.find(filter)
    .populate('subject', 'name code')
    .sort({ date: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  sendSuccess(res, {
    data: records,
    pagination: paginationMeta(total, page, limit),
  });
});

// ─── @GET /api/student/attendance/subject/:subjectId ────────────────────────
exports.getSubjectAttendance = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id });
  if (!student) return sendError(res, { statusCode: 404, message: 'Student profile not found' });

  const records = await Attendance.find({
    student: student._id,
    subject: req.params.subjectId,
  })
    .populate('subject', 'name code')
    .sort({ date: -1 });

  const total = records.length;
  const present = records.filter((r) => r.status === 'present').length;
  const percentage = total > 0 ? Math.round((present / total) * 100 * 10) / 10 : 0;

  // Monthly breakdown for bar chart
  const monthlyMap = {};
  records.forEach((r) => {
    const key = `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, '0')}`;
    if (!monthlyMap[key]) monthlyMap[key] = { total: 0, present: 0 };
    monthlyMap[key].total++;
    if (r.status === 'present') monthlyMap[key].present++;
  });

  sendSuccess(res, {
    data: {
      records,
      stats: { total, present, absent: total - present, percentage },
      monthly: monthlyMap,
    },
  });
});

// ─── @GET /api/student/analytics/monthly ────────────────────────────────────
exports.getMonthlyAnalytics = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id });
  if (!student) return sendError(res, { statusCode: 404, message: 'Student profile not found' });

  // Last 6 months of data
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const monthly = await Attendance.aggregate([
    {
      $match: {
        student: student._id,
        date: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
        },
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  sendSuccess(res, { data: monthly });
});

// ─── @GET /api/student/notifications ────────────────────────────────────────
exports.getNotifications = asyncHandler(async (req, res) => {
  const notifications = req.user.notifications
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 20);

  sendSuccess(res, { data: notifications });
});

// ─── @PUT /api/student/notifications/read ───────────────────────────────────
exports.markNotificationsRead = asyncHandler(async (req, res) => {
  await User.updateOne(
    { _id: req.user._id },
    { $set: { 'notifications.$[].isRead': true } }
  );
  sendSuccess(res, { message: 'All notifications marked as read' });
});

// ─── @PUT /api/student/profile ───────────────────────────────────────────────
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address, parentEmail, parentPhone } = req.body;

  // Update User document
  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { name, phone },
    { new: true, runValidators: true }
  );

  // Update Student profile
  const updatedStudent = await Student.findOneAndUpdate(
    { user: req.user._id },
    { address, parentEmail, parentPhone },
    { new: true, runValidators: true }
  );

  sendSuccess(res, { message: 'Profile updated', data: { user: updatedUser, student: updatedStudent } });
});
