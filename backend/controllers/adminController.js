const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError, paginationMeta } = require('../utils/apiResponse');
const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const { sendWelcomeEmail } = require('../services/emailService');

// ─── Dashboard ───────────────────────────────────────────────────────────────
exports.getDashboard = asyncHandler(async (req, res) => {
  const [totalStudents, totalFaculty, totalSubjects, totalClasses] = await Promise.all([
    Student.countDocuments(),
    Faculty.countDocuments(),
    Subject.countDocuments({ isActive: true }),
    Class.countDocuments({ isActive: true }),
  ]);

  // Attendance stats for the current month
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const monthlyStats = await Attendance.aggregate([
    { $match: { date: { $gte: monthStart } } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
  ]);

  const monthlyPresent = monthlyStats[0]?.present || 0;
  const monthlyTotal = monthlyStats[0]?.total || 0;
  const monthlyPercentage = monthlyTotal > 0 ? Math.round((monthlyPresent / monthlyTotal) * 100) : 0;

  // Students with low attendance
  const lowAttendanceCount = await Student.countDocuments({
    overallAttendancePercentage: { $lt: 75, $gt: 0 },
  });

  // Department-wise student distribution
  const departmentStats = await Student.aggregate([
    { $group: { _id: '$department', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  // Daily attendance trend (last 7 days)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const dailyTrend = await Attendance.aggregate([
    { $match: { date: { $gte: sevenDaysAgo } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  sendSuccess(res, {
    data: {
      totals: { totalStudents, totalFaculty, totalSubjects, totalClasses },
      monthlyStats: { monthlyPresent, monthlyTotal, monthlyPercentage },
      lowAttendanceCount,
      departmentStats,
      dailyTrend,
    },
  });
});

// ─── Student CRUD ─────────────────────────────────────────────────────────────
exports.getStudents = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, department, class: classId, lowAttendance } = req.query;
  const filter = {};

  if (department) filter.department = department;
  if (classId) filter.class = classId;
  if (lowAttendance === 'true') filter.overallAttendancePercentage = { $lt: 75, $gt: 0 };

  if (search) {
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

  const total = await Student.countDocuments(filter);
  const students = await Student.find(filter)
    .populate('user', 'name email phone isActive')
    .populate('class', 'name department year section')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  sendSuccess(res, { data: students, pagination: paginationMeta(total, page, limit) });
});

exports.createStudent = asyncHandler(async (req, res) => {
  const { name, email, password, rollNumber, department, phone, year, semester, section, class: classId, parentEmail } = req.body;

  const user = await User.create({ name, email, password, role: 'student', phone });
  const student = await Student.create({
    user: user._id, rollNumber, department, year, semester, section,
    class: classId, parentEmail,
  });

  if (classId) {
    await Class.findByIdAndUpdate(classId, { $addToSet: { students: student._id } });
  }

  // Send welcome email (non-blocking)
  sendWelcomeEmail({ email, name, role: 'student', password }).catch(console.error);

  await student.populate('user', 'name email');
  sendSuccess(res, { statusCode: 201, message: 'Student created', data: student });
});

exports.updateStudent = asyncHandler(async (req, res) => {
  const { name, phone, department, year, semester, section, class: classId, parentEmail, isActive } = req.body;

  const student = await Student.findById(req.params.id);
  if (!student) return sendError(res, { statusCode: 404, message: 'Student not found' });

  await User.findByIdAndUpdate(student.user, { name, phone, isActive });

  // Handle class change
  if (classId && classId !== String(student.class)) {
    if (student.class) {
      await Class.findByIdAndUpdate(student.class, { $pull: { students: student._id } });
    }
    await Class.findByIdAndUpdate(classId, { $addToSet: { students: student._id } });
  }

  const updated = await Student.findByIdAndUpdate(
    req.params.id,
    { department, year, semester, section, class: classId, parentEmail },
    { new: true }
  ).populate('user', 'name email phone isActive');

  sendSuccess(res, { message: 'Student updated', data: updated });
});

exports.deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return sendError(res, { statusCode: 404, message: 'Student not found' });

  // Remove from class
  if (student.class) {
    await Class.findByIdAndUpdate(student.class, { $pull: { students: student._id } });
  }

  await Student.findByIdAndDelete(req.params.id);
  await User.findByIdAndUpdate(student.user, { isActive: false }); // Soft-delete user

  sendSuccess(res, { message: 'Student deleted' });
});

// ─── Faculty CRUD ─────────────────────────────────────────────────────────────
exports.getFaculty = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, department } = req.query;
  const filter = {};
  if (department) filter.department = department;

  if (search) {
    const matchingUsers = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ],
      role: 'faculty',
    }).select('_id');
    filter.user = { $in: matchingUsers.map((u) => u._id) };
  }

  const total = await Faculty.countDocuments(filter);
  const faculty = await Faculty.find(filter)
    .populate('user', 'name email phone isActive')
    .populate('subjects', 'name code')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

  sendSuccess(res, { data: faculty, pagination: paginationMeta(total, page, limit) });
});

exports.createFaculty = asyncHandler(async (req, res) => {
  const { name, email, password, employeeId, department, phone, designation, qualification, experience } = req.body;

  const user = await User.create({ name, email, password, role: 'faculty', phone });
  const faculty = await Faculty.create({ user: user._id, employeeId, department, designation, qualification, experience });

  sendWelcomeEmail({ email, name, role: 'faculty', password }).catch(console.error);

  await faculty.populate('user', 'name email');
  sendSuccess(res, { statusCode: 201, message: 'Faculty created', data: faculty });
});

exports.updateFaculty = asyncHandler(async (req, res) => {
  const { name, phone, department, designation, qualification, experience, isActive } = req.body;

  const faculty = await Faculty.findById(req.params.id);
  if (!faculty) return sendError(res, { statusCode: 404, message: 'Faculty not found' });

  await User.findByIdAndUpdate(faculty.user, { name, phone, isActive });
  const updated = await Faculty.findByIdAndUpdate(
    req.params.id,
    { department, designation, qualification, experience },
    { new: true }
  ).populate('user', 'name email phone isActive');

  sendSuccess(res, { message: 'Faculty updated', data: updated });
});

exports.deleteFaculty = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);
  if (!faculty) return sendError(res, { statusCode: 404, message: 'Faculty not found' });

  await Faculty.findByIdAndDelete(req.params.id);
  await User.findByIdAndUpdate(faculty.user, { isActive: false });

  sendSuccess(res, { message: 'Faculty deleted' });
});

// ─── Subject CRUD ─────────────────────────────────────────────────────────────
exports.getSubjects = asyncHandler(async (req, res) => {
  const { department, semester } = req.query;
  const filter = {};
  if (department) filter.department = department;
  if (semester) filter.semester = parseInt(semester);

  const subjects = await Subject.find(filter)
    .populate({ path: 'faculty', populate: { path: 'user', select: 'name' } })
    .sort({ department: 1, semester: 1 });

  sendSuccess(res, { data: subjects });
});

exports.createSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.create(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Subject created', data: subject });
});

exports.updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!subject) return sendError(res, { statusCode: 404, message: 'Subject not found' });
  sendSuccess(res, { message: 'Subject updated', data: subject });
});

exports.deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findByIdAndDelete(req.params.id);
  if (!subject) return sendError(res, { statusCode: 404, message: 'Subject not found' });
  sendSuccess(res, { message: 'Subject deleted' });
});

// ─── Class CRUD ───────────────────────────────────────────────────────────────
exports.getClasses = asyncHandler(async (req, res) => {
  const { department } = req.query;
  const filter = {};
  if (department) filter.department = department;

  const classes = await Class.find(filter)
    .populate({ path: 'classTeacher', populate: { path: 'user', select: 'name' } })
    .populate('subjects', 'name code')
    .sort({ department: 1, year: 1 });

  sendSuccess(res, { data: classes });
});

exports.createClass = asyncHandler(async (req, res) => {
  const cls = await Class.create(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Class created', data: cls });
});

exports.updateClass = asyncHandler(async (req, res) => {
  const cls = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!cls) return sendError(res, { statusCode: 404, message: 'Class not found' });
  sendSuccess(res, { message: 'Class updated', data: cls });
});

exports.deleteClass = asyncHandler(async (req, res) => {
  const cls = await Class.findByIdAndDelete(req.params.id);
  if (!cls) return sendError(res, { statusCode: 404, message: 'Class not found' });
  sendSuccess(res, { message: 'Class deleted' });
});

// ─── Reports ──────────────────────────────────────────────────────────────────
exports.getAttendanceReport = asyncHandler(async (req, res) => {
  const { department, class: classId, startDate, endDate, subject } = req.query;

  const filter = {};
  if (subject) filter.subject = subject;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  const records = await Attendance.find(filter)
    .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
    .populate('subject', 'name code')
    .populate('class', 'name department')
    .sort({ date: -1 })
    .limit(1000);

  sendSuccess(res, { data: records });
});

// ─── Departments list (derived from existing data) ────────────────────────────
exports.getDepartments = asyncHandler(async (req, res) => {
  const departments = await Student.distinct('department');
  sendSuccess(res, { data: departments });
});
