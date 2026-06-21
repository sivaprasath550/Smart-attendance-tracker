const express = require('express');
const router = express.Router();
const {
  getDashboard,
  createSession,
  startSession,
  stopSession,
  getSessions,
  getSessionRecords,
  updateAttendance,
  searchStudents,
  getMySubjects,
  getAllClasses,
} = require('../controllers/facultyController');
const { protect, authorize } = require('../middleware/auth');
const { validate, sessionValidation } = require('../middleware/validate');

router.use(protect, authorize('faculty', 'admin'));

router.get('/dashboard', getDashboard);
router.get('/subjects', getMySubjects);
router.get('/classes', getAllClasses);
router.get('/students', searchStudents);

router.post('/session', sessionValidation, validate, createSession);
router.get('/sessions', getSessions);
router.get('/session/:id/records', getSessionRecords);
router.put('/session/:id/start', startSession);
router.put('/session/:id/stop', stopSession);

router.put('/attendance/:id', updateAttendance);

module.exports = router;
