const PDFDocument = require('pdfkit');
const excel4node = require('excel4node');
const { Parser } = require('json2csv');
const path = require('path');
const fs = require('fs');

// ─── PDF Report ──────────────────────────────────────────────────────────────
const generatePDFReport = (records, sessionInfo, res) => {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="attendance_report_${Date.now()}.pdf"`);
  doc.pipe(res);

  // Header
  doc.rect(0, 0, doc.page.width, 70).fill('#1e40af');
  doc.fillColor('white').fontSize(18).font('Helvetica-Bold')
    .text('Smart Attendance Management System', 40, 20);
  doc.fontSize(11).font('Helvetica')
    .text('Attendance Report', 40, 44);
  doc.fillColor('black').moveDown(2);

  // Session Info
  doc.fontSize(11).font('Helvetica-Bold').text('Session Details', 40, 85);
  doc.font('Helvetica').fontSize(10);
  if (sessionInfo) {
    doc.text(`Subject: ${sessionInfo.subjectName || '—'}`, 40, 100);
    doc.text(`Class: ${sessionInfo.className || '—'}`, 40, 115);
    doc.text(`Date: ${new Date(sessionInfo.date).toLocaleDateString()}`, 40, 130);
    doc.text(`Total Students: ${records.length}`, 280, 100);
    doc.text(`Present: ${records.filter((r) => r.status === 'present').length}`, 280, 115);
    doc.text(`Absent: ${records.filter((r) => r.status === 'absent').length}`, 280, 130);
  }

  // Table header
  const tableTop = 160;
  const colWidths = [30, 140, 100, 80, 80, 80];
  const colX = [40];
  colWidths.forEach((w, i) => { if (i > 0) colX.push(colX[i - 1] + colWidths[i - 1]); });

  doc.rect(40, tableTop - 5, 520, 22).fill('#1e40af');
  doc.fillColor('white').font('Helvetica-Bold').fontSize(9);
  ['#', 'Name', 'Roll No', 'Status', 'Method', 'Time'].forEach((h, i) => {
    doc.text(h, colX[i] + 4, tableTop + 2, { width: colWidths[i] - 8 });
  });

  // Table rows
  doc.fillColor('black').font('Helvetica').fontSize(9);
  records.forEach((record, idx) => {
    const y = tableTop + 22 + idx * 20;
    if (idx % 2 === 0) doc.rect(40, y - 4, 520, 20).fill('#f0f4ff');
    doc.fillColor('black');
    const statusColor = record.status === 'present' ? '#16a34a' : '#dc2626';
    doc.text(String(idx + 1), colX[0] + 4, y);
    doc.text(record.student?.user?.name || '—', colX[1] + 4, y, { width: colWidths[1] - 8 });
    doc.text(record.student?.rollNumber || '—', colX[2] + 4, y);
    doc.fillColor(statusColor).text(record.status.toUpperCase(), colX[3] + 4, y);
    doc.fillColor('black').text(record.markedBy || '—', colX[4] + 4, y);
    doc.text(record.markedAt ? new Date(record.markedAt).toLocaleTimeString() : '—', colX[5] + 4, y);
  });

  // Footer
  doc.fontSize(8).fillColor('#6b7280')
    .text(`Generated on ${new Date().toLocaleString()}`, 40, doc.page.height - 40, { align: 'center' });

  doc.end();
};

// ─── Excel Report ─────────────────────────────────────────────────────────────
const generateExcelReport = async (records, sessionInfo, res) => {
  const wb = new excel4node.Workbook();
  const ws = wb.addWorksheet('Attendance Report');

  // Header style
  const headerStyle = wb.createStyle({
    font: { bold: true, color: '#FFFFFF', size: 11 },
    fill: { type: 'pattern', patternType: 'solid', fgColor: '#1e40af' },
    alignment: { horizontal: 'center' },
  });

  const presentStyle = wb.createStyle({ font: { color: '#16a34a', bold: true } });
  const absentStyle = wb.createStyle({ font: { color: '#dc2626', bold: true } });

  // Title
  ws.cell(1, 1, 1, 6, true).string('Smart Attendance Report').style({
    font: { bold: true, size: 14, color: '#1e40af' },
    alignment: { horizontal: 'center' },
  });

  if (sessionInfo) {
    ws.cell(2, 1).string(`Subject: ${sessionInfo.subjectName || '—'}`);
    ws.cell(3, 1).string(`Date: ${new Date(sessionInfo.date).toLocaleDateString()}`);
  }

  // Column headers
  const headers = ['#', 'Name', 'Roll Number', 'Status', 'Method', 'Marked At'];
  headers.forEach((h, i) => {
    ws.cell(5, i + 1).string(h).style(headerStyle);
    ws.column(i + 1).setWidth(i === 1 ? 25 : 15);
  });

  // Data rows
  records.forEach((record, idx) => {
    const row = idx + 6;
    const isPresent = record.status === 'present';
    ws.cell(row, 1).number(idx + 1);
    ws.cell(row, 2).string(record.student?.user?.name || '—');
    ws.cell(row, 3).string(record.student?.rollNumber || '—');
    ws.cell(row, 4).string(record.status.toUpperCase()).style(isPresent ? presentStyle : absentStyle);
    ws.cell(row, 5).string(record.markedBy || '—');
    ws.cell(row, 6).string(record.markedAt ? new Date(record.markedAt).toLocaleString() : '—');
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="attendance_${Date.now()}.xlsx"`);

  wb.write('AttendanceReport.xlsx', res);
};

// ─── CSV Report ───────────────────────────────────────────────────────────────
const generateCSVReport = (records, res) => {
  const data = records.map((r, i) => ({
    '#': i + 1,
    Name: r.student?.user?.name || '—',
    'Roll Number': r.student?.rollNumber || '—',
    Status: r.status,
    Method: r.markedBy,
    Date: r.date ? new Date(r.date).toLocaleDateString() : '—',
    Time: r.markedAt ? new Date(r.markedAt).toLocaleTimeString() : '—',
  }));

  const parser = new Parser();
  const csv = parser.parse(data);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="attendance_${Date.now()}.csv"`);
  res.send(csv);
};

module.exports = { generatePDFReport, generateExcelReport, generateCSVReport };
