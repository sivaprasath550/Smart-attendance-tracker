const { createTransporter } = require('../config/email');

// ─── Low Attendance Alert ─────────────────────────────────────────────────────
const sendLowAttendanceAlert = async ({ studentEmail, studentName, overallPercentage, subjectStats, parentEmail }) => {
  const transporter = createTransporter();

  const subjectRows = subjectStats
    .filter((s) => s.percentage < 75)
    .map(
      (s) => `
        <tr>
          <td style="padding:8px;border:1px solid #ddd">${s.subjectName} (${s.subjectCode})</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:center">${s.total}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:center">${s.present}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:center;color:${s.percentage < 60 ? '#dc2626' : '#d97706'};font-weight:bold">${s.percentage}%</td>
        </tr>`
    )
    .join('');

  const html = `
  <!DOCTYPE html>
  <html>
  <body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
    <div style="background:#1e40af;color:white;padding:20px;border-radius:8px 8px 0 0;text-align:center">
      <h2 style="margin:0">⚠️ Low Attendance Warning</h2>
      <p style="margin:5px 0">Smart Attendance Management System</p>
    </div>
    <div style="background:#f8fafc;padding:20px;border:1px solid #e2e8f0">
      <p>Dear <strong>${studentName}</strong>,</p>
      <p>Your current attendance has fallen below the required <strong>75%</strong> threshold.</p>

      <div style="background:#fef3c7;border-left:4px solid #f59e0b;padding:12px;margin:16px 0;border-radius:4px">
        <strong>Overall Attendance: ${overallPercentage}%</strong>
      </div>

      <h3 style="color:#1e40af">Subject-wise Breakdown</h3>
      <table style="width:100%;border-collapse:collapse;margin-top:10px">
        <thead>
          <tr style="background:#1e40af;color:white">
            <th style="padding:10px;text-align:left">Subject</th>
            <th style="padding:10px">Total Classes</th>
            <th style="padding:10px">Present</th>
            <th style="padding:10px">Attendance %</th>
          </tr>
        </thead>
        <tbody>${subjectRows}</tbody>
      </table>

      <p style="margin-top:20px">Please ensure you attend classes regularly to avoid any academic consequences.</p>
      <p style="color:#6b7280;font-size:12px;margin-top:20px">
        This is an automated notification from Smart Attendance Management System.<br>
        Please do not reply to this email.
      </p>
    </div>
    <div style="background:#1e40af;color:white;padding:12px;text-align:center;border-radius:0 0 8px 8px;font-size:12px">
      Smart Attendance Management System
    </div>
  </body>
  </html>`;

  const recipients = [studentEmail];
  if (parentEmail) recipients.push(parentEmail);

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `Smart Attendance <${process.env.EMAIL_USER}>`,
    to: recipients.join(','),
    subject: `⚠️ Low Attendance Alert — ${overallPercentage}% Overall Attendance`,
    html,
  });
};

// ─── Welcome Email ─────────────────────────────────────────────────────────────
const sendWelcomeEmail = async ({ email, name, role, password }) => {
  const transporter = createTransporter();

  const html = `
  <!DOCTYPE html>
  <html>
  <body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
    <div style="background:#1e40af;color:white;padding:20px;border-radius:8px 8px 0 0;text-align:center">
      <h2 style="margin:0">Welcome to Smart Attendance</h2>
    </div>
    <div style="background:#f8fafc;padding:20px;border:1px solid #e2e8f0">
      <p>Dear <strong>${name}</strong>,</p>
      <p>Your account has been created successfully on the Smart Attendance Management System.</p>
      <div style="background:#dbeafe;border-radius:8px;padding:16px;margin:16px 0">
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Password:</strong> ${password}</p>
        <p><strong>Role:</strong> ${role.charAt(0).toUpperCase() + role.slice(1)}</p>
      </div>
      <p style="color:#dc2626">Please change your password after your first login.</p>
    </div>
  </body>
  </html>`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `Smart Attendance <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Welcome to Smart Attendance Management System',
    html,
  });
};

module.exports = { sendLowAttendanceAlert, sendWelcomeEmail };
