const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    // Reference to the base User document
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
    },
    semester: {
      type: Number,
      min: 1,
      max: 8,
    },
    year: {
      type: Number,
      min: 1,
      max: 4,
    },
    section: {
      type: String,
      trim: true,
    },
    parentEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    parentPhone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    // Face registration status
    faceRegistered: {
      type: Boolean,
      default: false,
    },
    faceImages: [
      {
        path: String,       // File path on disk
        registeredAt: { type: Date, default: Date.now },
      },
    ],
    // Cached overall attendance percentage (recalculated on each attendance save)
    overallAttendancePercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    // Track when the last low-attendance email was sent to avoid spam
    lastAlertSentAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

studentSchema.index({ rollNumber: 1 });
studentSchema.index({ department: 1 });
studentSchema.index({ class: 1 });

module.exports = mongoose.model('Student', studentSchema);
