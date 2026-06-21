const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const User = require('../models/User');
const { sendLowAttendanceAlert } = require('./emailService');

// Recalculate a student's overall attendance and trigger alert if below threshold
const recalculateAndAlert = async (studentId) => {
  const stats = await Attendance.aggregate([
    { $match: { student: studentId } },
    {
      $group: {
        _id: '$subject',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      },
    },
    {
      $lookup: { from: 'subjects', localField: '_id', foreignField: '_id', as: 'subjectData' },
    },
    { $unwind: { path: '$subjectData', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        subjectName: '$subjectData.name',
        subjectCode: '$subjectData.code',
        total: 1,
        present: 1,
        percentage: {
          $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1],
        },
      },
    },
  ]);

  const totalClasses = stats.reduce((s, r) => s + r.total, 0);
  const totalPresent = stats.reduce((s, r) => s + r.present, 0);
  const overallPercentage = totalClasses > 0
    ? Math.round((totalPresent / totalClasses) * 100 * 10) / 10
    : 0;

  // Persist updated percentage
  const student = await Student.findByIdAndUpdate(
    studentId,
    { overallAttendancePercentage: overallPercentage },
    { new: true }
  ).populate('user');

  const threshold = parseInt(process.env.ATTENDANCE_ALERT_THRESHOLD || '75', 10);

  if (overallPercentage < threshold) {
    // Only send alert once per day to avoid spam
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const alreadyAlerted = student.lastAlertSentAt && student.lastAlertSentAt > oneDayAgo;

    if (!alreadyAlerted) {
      try {
        await sendLowAttendanceAlert({
          studentEmail: student.user.email,
          studentName: student.user.name,
          overallPercentage,
          subjectStats: stats,
          parentEmail: student.parentEmail,
        });

        // Add in-app notification
        await User.findByIdAndUpdate(student.user._id, {
          $push: {
            notifications: {
              title: 'Low Attendance Alert',
              message: `Your overall attendance is ${overallPercentage}% — below the required 75%. Please attend classes regularly.`,
              type: 'warning',
            },
          },
        });

        await Student.findByIdAndUpdate(studentId, { lastAlertSentAt: new Date() });
      } catch (emailErr) {
        // Don't fail the attendance marking if email fails
        console.error('Failed to send attendance alert email:', emailErr.message);
      }
    }
  }

  return overallPercentage;
};

module.exports = { recalculateAndAlert };
