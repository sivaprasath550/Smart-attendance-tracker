const nodemailer = require('nodemailer');

// Create reusable transporter using environment credentials
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT, 10),
    secure: process.env.EMAIL_PORT === '465', // true for port 465, false for 587
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      // Allow self-signed certs in development
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
  });
};

// Verify transporter connection on startup (optional — remove in production if noisy)
const verifyEmailConnection = async () => {
  if (process.env.NODE_ENV === 'development') {
    try {
      const transporter = createTransporter();
      await transporter.verify();
      console.log('Email service ready');
    } catch (err) {
      console.warn('Email service not configured:', err.message);
    }
  }
};

module.exports = { createTransporter, verifyEmailConnection };
