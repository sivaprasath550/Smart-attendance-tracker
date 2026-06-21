const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getAttendanceHistory,
  getSubjectAttendance,
  getMonthlyAnalytics,
  getNotifications,
  markNotificationsRead,
  updateProfile,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');

// All student routes require authentication and 'student' role
router.use(protect, authorize('student'));

router.get('/dashboard', getDashboard);
router.get('/attendance', getAttendanceHistory);
router.get('/attendance/subject/:subjectId', getSubjectAttendance);
router.get('/analytics/monthly', getMonthlyAnalytics);
router.get('/notifications', getNotifications);
router.put('/notifications/read', markNotificationsRead);
router.put('/profile', updateProfile);

module.exports = router;
