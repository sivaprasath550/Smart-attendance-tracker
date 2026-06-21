const express = require('express');
const router = express.Router();
const { downloadPDF, downloadExcel, downloadCSV } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('faculty', 'admin'));

router.get('/pdf/:sessionId', downloadPDF);
router.get('/excel/:sessionId', downloadExcel);
router.get('/csv/:sessionId', downloadCSV);

module.exports = router;
