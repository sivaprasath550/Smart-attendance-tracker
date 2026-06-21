require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');

const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');

const seedDatabase = async () => {
  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  // ─── Clear existing data ─────────────────────────────────────────────────────
  await Promise.all([
    User.deleteMany(),
    Student.deleteMany(),
    Faculty.deleteMany(),
    Subject.deleteMany(),
    Class.deleteMany(),
    Attendance.deleteMany(),
    AttendanceSession.deleteMany(),
  ]);
  console.log('Cleared existing data');

  // ─── Create Admin ────────────────────────────────────────────────────────────
  // Use User.create() — triggers the pre-save bcrypt hook to hash passwords
  const adminUser = await User.create({
    name: 'System Admin',
    email: 'admin@college.edu',
    password: 'Admin@123',
    role: 'admin',
    phone: '9876543210',
  });
  console.log('Admin created:', adminUser.email);

  // ─── Create Faculty ──────────────────────────────────────────────────────────
  // IMPORTANT: Use User.create() one-by-one so the pre-save hook hashes each password
  const facultyUser1 = await User.create({
    name: 'Dr. Priya Sharma',
    email: 'priya@college.edu',
    password: 'Faculty@123',
    role: 'faculty',
    phone: '9001112222',
  });
  const facultyUser2 = await User.create({
    name: 'Prof. Rajan Kumar',
    email: 'rajan@college.edu',
    password: 'Faculty@123',
    role: 'faculty',
    phone: '9003334444',
  });
  const facultyUsers = [facultyUser1, facultyUser2];

  const facultyProfiles = await Faculty.insertMany([
    { user: facultyUsers[0]._id, employeeId: 'FAC001', department: 'Computer Science', designation: 'Assistant Professor', qualification: 'Ph.D Computer Science', experience: 8 },
    { user: facultyUsers[1]._id, employeeId: 'FAC002', department: 'Computer Science', designation: 'Associate Professor', qualification: 'M.Tech', experience: 12 },
  ]);
  console.log('Faculty created');

  // ─── Create Subjects ─────────────────────────────────────────────────────────
  const subjects = await Subject.insertMany([
    { name: 'Data Structures', code: 'CS201', department: 'Computer Science', semester: 3, credits: 4, faculty: facultyProfiles[0]._id },
    { name: 'Operating Systems', code: 'CS301', department: 'Computer Science', semester: 5, credits: 4, faculty: facultyProfiles[1]._id },
    { name: 'Database Management', code: 'CS302', department: 'Computer Science', semester: 5, credits: 3, faculty: facultyProfiles[0]._id },
    { name: 'Web Technologies', code: 'CS401', department: 'Computer Science', semester: 7, credits: 3, faculty: facultyProfiles[1]._id },
    { name: 'Machine Learning', code: 'CS402', department: 'Computer Science', semester: 7, credits: 4, faculty: facultyProfiles[0]._id },
  ]);
  console.log('Subjects created');

  await Faculty.findByIdAndUpdate(facultyProfiles[0]._id, {
    subjects: [subjects[0]._id, subjects[2]._id, subjects[4]._id],
  });
  await Faculty.findByIdAndUpdate(facultyProfiles[1]._id, {
    subjects: [subjects[1]._id, subjects[3]._id],
  });

  // ─── Create Classes ──────────────────────────────────────────────────────────
  const classes = await Class.insertMany([
    {
      name: 'CS-3A',
      department: 'Computer Science',
      year: 2,
      semester: 3,
      section: 'A',
      classTeacher: facultyProfiles[0]._id,
      subjects: [subjects[0]._id],
      academicYear: '2024-25',
    },
    {
      name: 'CS-5B',
      department: 'Computer Science',
      year: 3,
      semester: 5,
      section: 'B',
      classTeacher: facultyProfiles[1]._id,
      subjects: [subjects[1]._id, subjects[2]._id],
      academicYear: '2024-25',
    },
  ]);
  console.log('Classes created');

  await Faculty.findByIdAndUpdate(facultyProfiles[0]._id, { $push: { classes: classes[0]._id } });
  await Faculty.findByIdAndUpdate(facultyProfiles[1]._id, { $push: { classes: classes[1]._id } });

  // ─── Create Students ─────────────────────────────────────────────────────────
  // Use User.create() for each student so passwords get hashed by the pre-save hook
  const studentData = [
    { name: 'Arjun Patel',  email: 'arjun@student.edu',    roll: 'CS2001', classIdx: 0 },
    { name: 'Priya Nair',   email: 'priya.s@student.edu',  roll: 'CS2002', classIdx: 0 },
    { name: 'Ravi Verma',   email: 'ravi@student.edu',     roll: 'CS2003', classIdx: 0 },
    { name: 'Sneha Iyer',   email: 'sneha@student.edu',    roll: 'CS2004', classIdx: 0 },
    { name: 'Karan Singh',  email: 'karan@student.edu',    roll: 'CS3001', classIdx: 1 },
    { name: 'Meera Reddy',  email: 'meera@student.edu',    roll: 'CS3002', classIdx: 1 },
    { name: 'Rahul Gupta',  email: 'rahul@student.edu',    roll: 'CS3003', classIdx: 1 },
  ];

  const studentUsers = [];
  for (const s of studentData) {
    const u = await User.create({
      name: s.name,
      email: s.email,
      password: 'Student@123',
      role: 'student',
      phone: '900' + Math.floor(1000000 + Math.random() * 9000000),
    });
    studentUsers.push(u);
  }

  const studentProfiles = await Student.insertMany(
    studentData.map((s, i) => ({
      user: studentUsers[i]._id,
      rollNumber: s.roll,
      department: 'Computer Science',
      class: classes[s.classIdx]._id,
      year: s.classIdx === 0 ? 2 : 3,
      semester: s.classIdx === 0 ? 3 : 5,
      section: s.classIdx === 0 ? 'A' : 'B',
      parentEmail: `parent_${s.roll.toLowerCase()}@gmail.com`,
    }))
  );
  console.log('Students created');

  await Class.findByIdAndUpdate(classes[0]._id, {
    students: studentProfiles.slice(0, 4).map((s) => s._id),
  });
  await Class.findByIdAndUpdate(classes[1]._id, {
    students: studentProfiles.slice(4).map((s) => s._id),
  });

  // ─── Create Sample Attendance Sessions + Records ──────────────────────────────
  const today = new Date();

  for (let i = 9; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const presentCount = Math.floor(Math.random() * 2) + 3; // 3 or 4

    const session = await AttendanceSession.create({
      subject: subjects[0]._id,
      class: classes[0]._id,
      faculty: facultyProfiles[0]._id,
      date,
      status: 'completed',
      attendanceMethod: 'face',
      totalStudents: 4,
      presentCount,
      absentCount: 4 - presentCount,
      startTime: new Date(new Date(date).setHours(9, 0, 0)),
      endTime: new Date(new Date(date).setHours(10, 0, 0)),
    });

    const classStudents = studentProfiles.slice(0, 4);
    await Attendance.insertMany([
      ...classStudents.slice(0, presentCount).map((s) => ({
        session: session._id,
        student: s._id,
        subject: session.subject,
        class: session.class,
        date: session.date,
        status: 'present',
        markedBy: 'face',
        faceConfidence: 0.85 + Math.random() * 0.14,
        markedAt: session.startTime,
      })),
      ...classStudents.slice(presentCount).map((s) => ({
        session: session._id,
        student: s._id,
        subject: session.subject,
        class: session.class,
        date: session.date,
        status: 'absent',
        markedBy: 'manual',
        markedAt: session.endTime,
      })),
    ]);
  }

  // Update student overall attendance percentages
  for (const student of studentProfiles.slice(0, 4)) {
    const present = await Attendance.countDocuments({ student: student._id, status: 'present' });
    await Student.findByIdAndUpdate(student._id, {
      overallAttendancePercentage: Math.round((present / 10) * 100),
    });
  }

  console.log('Sample attendance data created');
  console.log('\n✅ Database seeded successfully!');
  console.log('\nLogin Credentials:');
  console.log('  Admin    → admin@college.edu   / Admin@123');
  console.log('  Faculty  → priya@college.edu   / Faculty@123');
  console.log('  Student  → arjun@student.edu   / Student@123');

  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
