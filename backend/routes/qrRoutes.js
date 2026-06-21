const express = require('express');
const router = express.Router();
const { generateQR, scanQR } = require('../controllers/qrController');
const { protect, authorize } = require('../middleware/auth');

// Faculty generates a new QR for their active session
router.post('/generate', protect, authorize('faculty', 'admin'), generateQR);

// Student scans and submits the QR token
router.post('/scan', protect, authorize('student'), scanQR);

module.exports = router;
