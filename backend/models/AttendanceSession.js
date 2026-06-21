const mongoose = require('mongoose');

const attendanceSessionSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: Date,
    },
    endTime: {
      type: Date,
    },
    // Session lifecycle: draft → active → completed
    status: {
      type: String,
      enum: ['draft', 'active', 'completed'],
      default: 'draft',
    },
    // How students mark attendance in this session
    attendanceMethod: {
      type: String,
      enum: ['face', 'qr', 'manual'],
      default: 'face',
    },
    // QR code data — only populated for 'qr' method
    qrCode: {
      token: String,         // Signed JWT for validation
      code: String,          // Short code embedded in QR (SAT:XXXX)
      expiresAt: Date,       // 30-second expiry
      imageDataUrl: String,  // Base64 PNG for frontend display
    },
    totalStudents: {
      type: Number,
      default: 0,
    },
    presentCount: {
      type: Number,
      default: 0,
    },
    absentCount: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

attendanceSessionSchema.index({ subject: 1, date: -1 });
attendanceSessionSchema.index({ class: 1, date: -1 });
attendanceSessionSchema.index({ faculty: 1 });
attendanceSessionSchema.index({ status: 1 });
attendanceSessionSchema.index({ 'qrCode.code': 1 });

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);
