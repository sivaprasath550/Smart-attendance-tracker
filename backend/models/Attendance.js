const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AttendanceSession',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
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
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'late'],
      required: true,
    },
    // Method used to mark this particular student
    markedBy: {
      type: String,
      enum: ['face', 'qr', 'manual'],
      required: true,
    },
    // Confidence score from face recognition (0–1)
    faceConfidence: {
      type: Number,
      min: 0,
      max: 1,
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
    // Prevent marking the same student twice in the same session
    // Enforced by unique compound index below
  },
  { timestamps: true }
);

// One record per student per session — prevents duplicates at DB level
attendanceSchema.index({ session: 1, student: 1 }, { unique: true });
attendanceSchema.index({ student: 1, date: -1 });
attendanceSchema.index({ subject: 1, student: 1 });
attendanceSchema.index({ date: -1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
