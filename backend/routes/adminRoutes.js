const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getStudents, createStudent, updateStudent, deleteStudent,
  getFaculty, createFaculty, updateFaculty, deleteFaculty,
  getSubjects, createSubject, updateSubject, deleteSubject,
  getClasses, createClass, updateClass, deleteClass,
  getAttendanceReport, getDepartments,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/departments', getDepartments);
router.get('/reports/attendance', getAttendanceReport);

// Students
router.route('/students').get(getStudents).post(createStudent);
router.route('/students/:id').put(updateStudent).delete(deleteStudent);

// Faculty
router.route('/faculty').get(getFaculty).post(createFaculty);
router.route('/faculty/:id').put(updateFaculty).delete(deleteFaculty);

// Subjects
router.route('/subjects').get(getSubjects).post(createSubject);
router.route('/subjects/:id').put(updateSubject).delete(deleteSubject);

// Classes
router.route('/classes').get(getClasses).post(createClass);
router.route('/classes/:id').put(updateClass).delete(deleteClass);

module.exports = router;
