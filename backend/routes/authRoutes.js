const express = require('express');
const router = express.Router();
const {
  login,
  registerStudent,
  getMe,
  changePassword,
  logout,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const {
  validate,
  loginValidation,
  registerStudentValidation,
  changePasswordValidation,
} = require('../middleware/validate');

router.post('/login', loginValidation, validate, login);
router.post('/register', registerStudentValidation, validate, registerStudent);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePasswordValidation, validate, changePassword);
router.post('/logout', protect, logout);

module.exports = router;
