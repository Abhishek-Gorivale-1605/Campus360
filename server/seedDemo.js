require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const Department = require("./models/Department");
const Faculty = require("./models/Faculty");
const Student = require("./models/Student");
const Subject = require("./models/Subject");
const Attendance = require("./models/Attendance");
const Exam = require("./models/Exam");
const Marks = require("./models/Marks");
const Notice = require("./models/Notice");
const User = require("./models/User");

// Idempotent demo data seeder for Campus360 lab demos and screenshots
async function seedDemo() {
  await connectDB();

  // 1. Departments
  const deptData = [
    { name: "Computer Science", code: "CSE" },
    { name: "Information Technology", code: "IT" },
  ];
  for (const item of deptData) {
    await Department.findOneAndUpdate(
      { code: item.code },
      item,
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }

  // 2. Faculty
  const meera = await Faculty.findOneAndUpdate(
    { email: "meera@campus360.edu" },
    {
      name: "Dr. Meera Nair",
      email: "meera@campus360.edu",
      department: "Computer Science",
      designation: "Associate Professor",
      phone: "9876543210",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  const rajesh = await Faculty.findOneAndUpdate(
    { email: "rajesh@campus360.edu" },
    {
      name: "Prof. Rajesh Kulkarni",
      email: "rajesh@campus360.edu",
      department: "Information Technology",
      designation: "Assistant Professor",
      phone: "9876543211",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  // 3. Students
  const aarav = await Student.findOneAndUpdate(
    { rollNo: "CS2024001" },
    {
      name: "Aarav Sharma",
      rollNo: "CS2024001",
      email: "aarav@campus360.edu",
      department: "Computer Science",
      semester: 5,
      phone: "9876543201",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  const priya = await Student.findOneAndUpdate(
    { rollNo: "CS2024002" },
    {
      name: "Priya Patel",
      rollNo: "CS2024002",
      email: "priya@campus360.edu",
      department: "Computer Science",
      semester: 5,
      phone: "9876543202",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  const rohan = await Student.findOneAndUpdate(
    { rollNo: "CS2024003" },
    {
      name: "Rohan Verma",
      rollNo: "CS2024003",
      email: "rohan@campus360.edu",
      department: "Computer Science",
      semester: 5,
      phone: "9876543203",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  const sneha = await Student.findOneAndUpdate(
    { rollNo: "IT2024001" },
    {
      name: "Sneha Joshi",
      rollNo: "IT2024001",
      email: "sneha@campus360.edu",
      department: "Information Technology",
      semester: 3,
      phone: "9876543204",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  // 4. Subjects
  const cs501 = await Subject.findOneAndUpdate(
    { code: "CS501" },
    {
      name: "Web Technology",
      code: "CS501",
      department: "Computer Science",
      semester: 5,
      credits: 4,
      faculty: meera._id,
      facultyName: meera.name,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  const cs502 = await Subject.findOneAndUpdate(
    { code: "CS502" },
    {
      name: "Database Management Systems",
      code: "CS502",
      department: "Computer Science",
      semester: 5,
      credits: 4,
      faculty: meera._id,
      facultyName: meera.name,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await Subject.findOneAndUpdate(
    { code: "IT301" },
    {
      name: "Data Structures",
      code: "IT301",
      department: "Information Technology",
      semester: 3,
      credits: 4,
      faculty: rajesh._id,
      facultyName: rajesh.name,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  // 5. Attendance (Priya has 50% in CS501 to demonstrate <75% warning)
  const attendanceSessions = [
    {
      subject: cs501._id,
      date: "2026-12-01",
      markedBy: meera.name,
      records: [
        { student: aarav._id, status: "present" },
        { student: priya._id, status: "present" },
        { student: rohan._id, status: "present" },
      ],
    },
    {
      subject: cs501._id,
      date: "2026-12-02",
      markedBy: meera.name,
      records: [
        { student: aarav._id, status: "present" },
        { student: priya._id, status: "absent" },
        { student: rohan._id, status: "present" },
      ],
    },
    {
      subject: cs501._id,
      date: "2026-12-03",
      markedBy: meera.name,
      records: [
        { student: aarav._id, status: "present" },
        { student: priya._id, status: "absent" },
        { student: rohan._id, status: "present" },
      ],
    },
    {
      subject: cs501._id,
      date: "2026-12-04",
      markedBy: meera.name,
      records: [
        { student: aarav._id, status: "present" },
        { student: priya._id, status: "present" },
        { student: rohan._id, status: "absent" },
      ],
    },
    {
      subject: cs502._id,
      date: "2026-12-03",
      markedBy: meera.name,
      records: [
        { student: aarav._id, status: "present" },
        { student: priya._id, status: "present" },
        { student: rohan._id, status: "present" },
      ],
    },
    {
      subject: cs502._id,
      date: "2026-12-04",
      markedBy: meera.name,
      records: [
        { student: aarav._id, status: "present" },
        { student: priya._id, status: "present" },
        { student: rohan._id, status: "absent" },
      ],
    },
  ];

  for (const session of attendanceSessions) {
    await Attendance.findOneAndUpdate(
      { subject: session.subject, date: session.date },
      session,
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }

  // 6. Exams
  const unitTestCs501 = await Exam.findOneAndUpdate(
    { title: "Unit Test 1", subject: cs501._id, date: "2026-12-01" },
    {
      title: "Unit Test 1",
      subject: cs501._id,
      date: "2026-12-01",
      startTime: "10:00",
      durationMinutes: 60,
      maxMarks: 50,
      passMarks: 20,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await Exam.findOneAndUpdate(
    { title: "Midterm Examination", subject: cs501._id, date: "2026-12-20" },
    {
      title: "Midterm Examination",
      subject: cs501._id,
      date: "2026-12-20",
      startTime: "10:00",
      durationMinutes: 120,
      maxMarks: 100,
      passMarks: 40,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await Exam.findOneAndUpdate(
    { title: "Midterm Examination", subject: cs502._id, date: "2026-12-22" },
    {
      title: "Midterm Examination",
      subject: cs502._id,
      date: "2026-12-22",
      startTime: "10:00",
      durationMinutes: 120,
      maxMarks: 100,
      passMarks: 40,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  // 7. Marks for Unit Test 1 (Aarav + Priya only; Rohan stays attendance-only; Sneha has no data)
  const sampleMarks = [
    { exam: unitTestCs501._id, student: aarav._id, marksObtained: 46 },
    { exam: unitTestCs501._id, student: priya._id, marksObtained: 39 },
  ];

  for (const m of sampleMarks) {
    await Marks.findOneAndUpdate(
      { exam: m.exam, student: m.student },
      m,
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }
  await Marks.deleteMany({ student: { $in: [rohan._id, sneha._id] } });

  // 8. Users (Admin, Faculty, Students)
  const adminHash = await bcrypt.hash("admin123", 10);
  const defaultHash = await bcrypt.hash("password123", 10);

  const adminUser = await User.findOneAndUpdate(
    { email: "admin@campus360.edu" },
    {
      name: "System Admin",
      email: "admin@campus360.edu",
      passwordHash: adminHash,
      role: "admin",
      profile: null,
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await User.findOneAndUpdate(
    { email: "meera@campus360.edu" },
    {
      name: meera.name,
      email: "meera@campus360.edu",
      passwordHash: defaultHash,
      role: "faculty",
      profile: meera._id,
      profileModel: "Faculty",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await User.findOneAndUpdate(
    { email: "aarav@campus360.edu" },
    {
      name: aarav.name,
      email: "aarav@campus360.edu",
      passwordHash: defaultHash,
      role: "student",
      profile: aarav._id,
      profileModel: "Student",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  await User.findOneAndUpdate(
    { email: "priya@campus360.edu" },
    {
      name: priya.name,
      email: "priya@campus360.edu",
      passwordHash: defaultHash,
      role: "student",
      profile: priya._id,
      profileModel: "Student",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  // Rohan: attendance only (no marks)
  await User.findOneAndUpdate(
    { email: "rohan@campus360.edu" },
    {
      name: rohan.name,
      email: "rohan@campus360.edu",
      passwordHash: defaultHash,
      role: "student",
      profile: rohan._id,
      profileModel: "Student",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  // Sneha: new-student state (no attendance, no marks yet)
  await User.findOneAndUpdate(
    { email: "sneha@campus360.edu" },
    {
      name: sneha.name,
      email: "sneha@campus360.edu",
      passwordHash: defaultHash,
      role: "student",
      profile: sneha._id,
      profileModel: "Student",
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );

  // 9. Notices
  const sampleNotices = [
    {
      title: "Welcome to Campus360 Portal",
      body: "All students and faculty can now view schedules, attendance, marks, and announcements online.",
      audience: { type: "all", department: "", semester: null },
      postedBy: adminUser._id,
    },
    {
      title: "CS501 Web Technology Lab Submission",
      body: "Submit your MERN mini-project documentation and Postman screenshots by Friday.",
      audience: {
        type: "department",
        department: "Computer Science",
        semester: null,
      },
      postedBy: adminUser._id,
    },
    {
      title: "Semester 5 Midterm Timetable Released",
      body: "Midterm examinations for Semester 5 begin on December 20 at 10:00 AM.",
      audience: {
        type: "semester",
        department: "Computer Science",
        semester: 5,
      },
      postedBy: adminUser._id,
    },
  ];

  for (const notice of sampleNotices) {
    await Notice.findOneAndUpdate(
      { title: notice.title },
      notice,
      { upsert: true, returnDocument: "after", runValidators: true }
    );
  }

  console.log("Demo data seeded successfully!");
  console.log("Demo logins:");
  console.log("  Admin  : admin@campus360.edu / admin123");
  console.log("  Faculty: meera@campus360.edu / password123");
  console.log("  Student: aarav@campus360.edu / password123 (full attendance + marks)");
  console.log("  Student: priya@campus360.edu / password123 (low attendance warning + marks)");
  console.log("  Student: rohan@campus360.edu / password123 (attendance only, no marks)");
  console.log("  Student: sneha@campus360.edu / password123 (brand-new state: no attendance/marks)");

  await mongoose.disconnect();
}

seedDemo().catch((err) => {
  console.error("Failed to seed demo data:", err.message);
  process.exit(1);
});
