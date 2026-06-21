const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');

// ─── Helper ──────────────────────────────────────────────────────────────────
// Build token response and update lastLogin
const sendTokenResponse = async (user, statusCode, res) => {
  const token = user.getSignedJwtToken();

  // Update last login timestamp
  await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

  return res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage,
    },
  });
};

// ─── @POST /api/auth/login ───────────────────────────────────────────────────
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select password (it's excluded by default with select: false)
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return sendError(res, { statusCode: 401, message: 'Invalid credentials' });
  }

  if (!user.isActive) {
    return sendError(res, { statusCode: 403, message: 'Account is deactivated — contact admin' });
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return sendError(res, { statusCode: 401, message: 'Invalid credentials' });
  }

  await sendTokenResponse(user, 200, res);
});

// ─── @POST /api/auth/register (student self-registration) ───────────────────
exports.registerStudent = asyncHandler(async (req, res) => {
  const { name, email, password, rollNumber, department, phone, year, semester, section, parentEmail } = req.body;

  // Check for existing user
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return sendError(res, { statusCode: 400, message: 'Email already registered' });
  }

  const existingRoll = await Student.findOne({ rollNumber });
  if (existingRoll) {
    return sendError(res, { statusCode: 400, message: 'Roll number already exists' });
  }

  // Create base User
  const user = await User.create({ name, email, password, role: 'student', phone });

  // Create Student profile linked to User
  await Student.create({
    user: user._id,
    rollNumber,
    department,
    year,
    semester,
    section,
    parentEmail,
  });

  await sendTokenResponse(user, 201, res);
});

// ─── @GET /api/auth/me ───────────────────────────────────────────────────────
exports.getMe = asyncHandler(async (req, res) => {
  const user = req.user; // Attached by protect middleware

  // Fetch role-specific profile
  let profile = null;
  if (user.role === 'student') {
    profile = await Student.findOne({ user: user._id })
      .populate('class', 'name department year section')
      .lean();
  } else if (user.role === 'faculty') {
    profile = await Faculty.findOne({ user: user._id })
      .populate('subjects', 'name code')
      .lean();
  }

  sendSuccess(res, {
    data: { user, profile },
  });
});

// ─── @PUT /api/auth/change-password ─────────────────────────────────────────
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    return sendError(res, { statusCode: 401, message: 'Current password is incorrect' });
  }

  user.password = newPassword;
  await user.save(); // Pre-save hook will hash it

  sendSuccess(res, { message: 'Password updated successfully' });
});

// ─── @POST /api/auth/logout ──────────────────────────────────────────────────
// Since we use stateless JWT, logout is handled client-side (delete token)
// This endpoint exists for audit logging purposes
exports.logout = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Logged out successfully' });
});
