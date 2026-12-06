const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Subject = require("../models/Subject");
const User = require("../models/User");
const { isFacultyAssignedToSubject } = require("../middleware/auth");
const { createNotifications } = require("./notificationController");

// Minimum attendance percentage required before flagging as low attendance
const LOW_ATTENDANCE_THRESHOLD = 75;

function handleAttendanceError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.code === 11000) {
    return res.status(400).json({
      message: "Attendance for this subject and date already exists",
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  return res.status(500).json({ message: "Server error" });
}

// POST /api/attendance - Create or update attendance for a subject and date
const markAttendance = async (req, res) => {
  try {
    const { subject, date, records } = req.body || {};

    if (!subject || !mongoose.Types.ObjectId.isValid(subject)) {
      return res.status(400).json({ message: "Valid subject ID is required" });
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      return res
        .status(400)
        .json({ message: "Date is required in YYYY-MM-DD format" });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one student record is required" });
    }

    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (!isFacultyAssignedToSubject(req.user, subjectDoc)) {
      return res.status(403).json({
        message: "Forbidden: you can only mark attendance for your own subjects",
      });
    }

    // Ensure no duplicate student entries in the same attendance sheet
    const seenStudents = new Set();
    for (const item of records) {
      if (!item.student || !mongoose.Types.ObjectId.isValid(item.student)) {
        return res.status(400).json({ message: "Invalid student ID in records" });
      }
      const idStr = String(item.student);
      if (seenStudents.has(idStr)) {
        return res
          .status(400)
          .json({ message: "Duplicate student entry in attendance records" });
      }
      seenStudents.add(idStr);
    }

    const existing = await Attendance.findOne({ subject, date });

    // Always set markedBy from authenticated user, ignoring any client value
    const saved = await Attendance.findOneAndUpdate(
      { subject, date },
      {
        subject,
        date,
        records,
        markedBy: req.user.name,
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    )
      .populate("subject", "name code department semester")
      .populate("records.student", "name rollNo department semester");

    // Check updated subject attendance for every student on this sheet and notify if below 75%
    const allSubjectSessions = await Attendance.find({ subject }).select(
      "records"
    );
    const statsByStudent = new Map();
    for (const session of allSubjectSessions) {
      for (const rec of session.records || []) {
        const sId = String(rec.student);
        if (!statsByStudent.has(sId)) {
          statsByStudent.set(sId, { present: 0, total: 0 });
        }
        const entry = statsByStudent.get(sId);
        entry.total += 1;
        if (rec.status === "present") entry.present += 1;
      }
    }

    const lowStudentIds = [];
    const lowPctByStudent = new Map();
    for (const item of records) {
      const sId = String(item.student);
      const stat = statsByStudent.get(sId);
      if (!stat || stat.total === 0) continue;
      const pct = Math.round((stat.present / stat.total) * 10000) / 100;
      if (pct < LOW_ATTENDANCE_THRESHOLD) {
        lowStudentIds.push(sId);
        lowPctByStudent.set(sId, pct);
      }
    }

    if (lowStudentIds.length > 0) {
      const studentUsers = await User.find({
        role: "student",
        profile: { $in: lowStudentIds },
      }).select("_id profile");

      for (const u of studentUsers) {
        const pct = lowPctByStudent.get(String(u.profile));
        await createNotifications([u._id], {
          type: "attendance",
          message: `Low attendance alert: ${subjectDoc.code} is at ${pct}% (below ${LOW_ATTENDANCE_THRESHOLD}%)`,
          link: "/attendance",
        });
      }
    }

    return res.status(existing ? 200 : 201).json(saved);
  } catch (err) {
    return handleAttendanceError(res, err);
  }
};

// GET /api/attendance?subject=&date=
const getAttendance = async (req, res) => {
  try {
    const filter = {};

    if (req.query.subject) {
      if (!mongoose.Types.ObjectId.isValid(req.query.subject)) {
        return res.status(400).json({ message: "Invalid subject ID filter" });
      }
      if (req.user.role === "faculty") {
        const subjectDoc = await Subject.findById(req.query.subject);
        if (!subjectDoc) {
          return res.status(404).json({ message: "Subject not found" });
        }
        if (!isFacultyAssignedToSubject(req.user, subjectDoc)) {
          return res.status(403).json({
            message:
              "Forbidden: you can only view attendance for your own subjects",
          });
        }
      }
      filter.subject = req.query.subject;
    }

    if (req.query.date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date))) {
        return res
          .status(400)
          .json({ message: "Date filter must be in YYYY-MM-DD format" });
      }
      filter.date = req.query.date;
    }

    let docs = await Attendance.find(filter)
      .populate(
        "subject",
        "name code department semester faculty facultyName"
      )
      .populate("records.student", "name rollNo department semester")
      .sort({ date: -1, createdAt: -1 });

    if (req.user.role === "faculty" && !req.query.subject) {
      docs = docs.filter((doc) =>
        isFacultyAssignedToSubject(req.user, doc.subject)
      );
    }

    return res.status(200).json(docs);
  } catch (err) {
    return handleAttendanceError(res, err);
  }
};

// GET /api/attendance/student/:studentId - Per-subject attendance percentage
const getStudentAttendance = async (req, res) => {
  try {
    const { studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    if (
      req.user?.role === "student" &&
      String(req.user.profile) !== String(studentId)
    ) {
      return res
        .status(403)
        .json({ message: "Forbidden: you can only view your own attendance" });
    }

    const student = await Student.findById(studentId).select(
      "name rollNo department semester"
    );
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const docs = await Attendance.find({ "records.student": studentId }).populate(
      "subject",
      "name code department semester"
    );

    const bySubject = new Map();

    for (const doc of docs) {
      if (!doc.subject) continue;
      const subjId = String(doc.subject._id);
      const studentRecord = doc.records.find(
        (r) => String(r.student) === studentId
      );
      if (!studentRecord) continue;

      if (!bySubject.has(subjId)) {
        bySubject.set(subjId, {
          subject: doc.subject,
          totalClasses: 0,
          presentClasses: 0,
          absentClasses: 0,
        });
      }

      const entry = bySubject.get(subjId);
      entry.totalClasses += 1;
      if (studentRecord.status === "present") {
        entry.presentClasses += 1;
      } else {
        entry.absentClasses += 1;
      }
    }

    const summary = Array.from(bySubject.values()).map((entry) => {
      const percentage =
        entry.totalClasses > 0
          ? Math.round((entry.presentClasses / entry.totalClasses) * 10000) / 100
          : 0;
      return {
        ...entry,
        percentage,
        isLow: percentage < LOW_ATTENDANCE_THRESHOLD,
      };
    });

    return res.status(200).json({
      student,
      threshold: LOW_ATTENDANCE_THRESHOLD,
      summary,
    });
  } catch (err) {
    return handleAttendanceError(res, err);
  }
};

// GET /api/attendance/summary?subject=<subjectId> - Class-level summary for a subject
const getSubjectSummary = async (req, res) => {
  try {
    const { subject } = req.query;
    if (!subject || !mongoose.Types.ObjectId.isValid(subject)) {
      return res.status(400).json({ message: "Valid subject ID is required" });
    }

    const subjectDoc = await Subject.findById(subject).select(
      "name code department semester faculty facultyName"
    );
    if (!subjectDoc) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (!isFacultyAssignedToSubject(req.user, subjectDoc)) {
      return res.status(403).json({
        message: "Forbidden: you can only view summary for your own subjects",
      });
    }

    const docs = await Attendance.find({ subject }).populate(
      "records.student",
      "name rollNo department semester"
    );

    const byStudent = new Map();

    for (const doc of docs) {
      for (const rec of doc.records) {
        if (!rec.student) continue;
        const studId = String(rec.student._id);

        if (!byStudent.has(studId)) {
          byStudent.set(studId, {
            student: rec.student,
            totalClasses: 0,
            presentClasses: 0,
            absentClasses: 0,
          });
        }

        const entry = byStudent.get(studId);
        entry.totalClasses += 1;
        if (rec.status === "present") {
          entry.presentClasses += 1;
        } else {
          entry.absentClasses += 1;
        }
      }
    }

    const students = Array.from(byStudent.values())
      .map((entry) => {
        const percentage =
          entry.totalClasses > 0
            ? Math.round((entry.presentClasses / entry.totalClasses) * 10000) /
              100
            : 0;
        return {
          ...entry,
          percentage,
          isLow: percentage < LOW_ATTENDANCE_THRESHOLD,
        };
      })
      .sort((a, b) =>
        (a.student.rollNo || "").localeCompare(b.student.rollNo || "")
      );

    return res.status(200).json({
      subject: subjectDoc,
      threshold: LOW_ATTENDANCE_THRESHOLD,
      totalSessions: docs.length,
      students,
    });
  } catch (err) {
    return handleAttendanceError(res, err);
  }
};

module.exports = {
  markAttendance,
  getAttendance,
  getStudentAttendance,
  getSubjectSummary,
};
