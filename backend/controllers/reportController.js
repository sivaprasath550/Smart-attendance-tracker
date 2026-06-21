const asyncHandler = require('../utils/asyncHandler');
const { sendError } = require('../utils/apiResponse');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const { generatePDFReport, generateExcelReport, generateCSVReport } = require('../services/reportService');

// Fetch records and session info common to all report types
const getReportData = async (sessionId, filters = {}) => {
  const session = sessionId
    ? await AttendanceSession.findById(sessionId)
        .populate('subject', 'name code')
        .populate('class', 'name department')
        .lean()
    : null;

  const query = sessionId ? { session: sessionId } : filters;

  const records = await Attendance.find(query)
    .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
    .populate('subject', 'name code')
    .sort({ 'student.rollNumber': 1 })
    .lean();

  const sessionInfo = session
    ? {
        subjectName: session.subject?.name,
        className: session.class?.name,
        date: session.date,
      }
    : null;

  return { records, sessionInfo };
};

// ─── @GET /api/reports/pdf/:sessionId ───────────────────────────────────────
exports.downloadPDF = asyncHandler(async (req, res) => {
  const { records, sessionInfo } = await getReportData(req.params.sessionId);
  if (!records.length) return sendError(res, { statusCode: 404, message: 'No records found' });
  generatePDFReport(records, sessionInfo, res);
});

// ─── @GET /api/reports/excel/:sessionId ─────────────────────────────────────
exports.downloadExcel = asyncHandler(async (req, res) => {
  const { records, sessionInfo } = await getReportData(req.params.sessionId);
  if (!records.length) return sendError(res, { statusCode: 404, message: 'No records found' });
  await generateExcelReport(records, sessionInfo, res);
});

// ─── @GET /api/reports/csv/:sessionId ───────────────────────────────────────
exports.downloadCSV = asyncHandler(async (req, res) => {
  const { records } = await getReportData(req.params.sessionId);
  if (!records.length) return sendError(res, { statusCode: 404, message: 'No records found' });
  generateCSVReport(records, res);
});
