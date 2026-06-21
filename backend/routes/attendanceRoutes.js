const express = require('express');
const router = express.Router();
const { markByFace, markManually, getSessionLiveStatus } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.post('/face', protect, authorize('faculty', 'admin'), markByFace);
router.post('/manual', protect, authorize('faculty', 'admin'), markManually);
router.get('/session/:sessionId/status', protect, authorize('faculty', 'admin'), getSessionLiveStatus);

module.exports = router;
