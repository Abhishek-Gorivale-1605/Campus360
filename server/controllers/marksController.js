const mongoose = require("mongoose");
const Marks = require("../models/Marks");
const Exam = require("../models/Exam");
const Student = require("../models/Student");
const User = require("../models/User");
const { isFacultyAssignedToSubject } = require("../middleware/auth");
const { createNotifications } = require("./notificationController");

// Default percentage-based grading scale (easy to adjust here)
const GRADE_SCALE = [
  { grade: "O", minPercentage: 90, points: 10 },
  { grade: "A", minPercentage: 80, points: 9 },
  { grade: "B", minPercentage: 70, points: 8 },
  { grade: "C", minPercentage: 60, points: 7 },
  { grade: "D", minPercentage: 50, points: 6 },
  { grade: "F", minPercentage: 0, points: 0 },
];

function calculateGrade(percentage) {
  for (const band of GRADE_SCALE) {
    if (percentage >= band.minPercentage) {
      return band.grade;
    }
  }
  return "F";
}

function getGradePoints(grade) {
  const match = GRADE_SCALE.find((band) => band.grade === grade);
  return match ? match.points : 0;
}

function formatMarksResult(doc) {
  const maxMarks = doc.exam?.maxMarks || 0;
  const passMarks = doc.exam?.passMarks || 0;
  const percentage =
    maxMarks > 0
      ? Math.round((doc.marksObtained / maxMarks) * 10000) / 100
      : 0;
  const passed = doc.marksObtained >= passMarks;

  return {
    _id: doc._id,
    exam: doc.exam,
    student: doc.student,
    marksObtained: doc.marksObtained,
    markedBy: doc.markedBy || "",
    maxMarks,
    passMarks,
    percentage,
    grade: calculateGrade(percentage),
    passed,
    status: passed ? "Pass" : "Fail",
    updatedAt: doc.updatedAt,
  };
}

function handleMarksError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.code === 11000) {
    return res
      .status(400)
      .json({ message: "Marks for this student and exam already exist" });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  return res.status(500).json({ message: "Server error" });
}

// POST /api/marks - Create or update marks for (exam, student)
const saveMarks = async (req, res) => {
  try {
    const { exam, student, marksObtained } = req.body || {};

    if (!exam || !mongoose.Types.ObjectId.isValid(exam)) {
      return res.status(400).json({ message: "Valid exam ID is required" });
    }
    if (!student || !mongoose.Types.ObjectId.isValid(student)) {
      return res.status(400).json({ message: "Valid student ID is required" });
    }

    const numericMarks = Number(marksObtained);
    if (
      marksObtained === undefined ||
      marksObtained === null ||
      String(marksObtained).trim() === "" ||
      Number.isNaN(numericMarks)
    ) {
      return res.status(400).json({ message: "Marks obtained must be a number" });
    }

    const [examDoc, studentDoc] = await Promise.all([
      Exam.findById(exam).populate(
        "subject",
        "name code department semester faculty facultyName"
      ),
      Student.findById(student),
    ]);

    if (!examDoc) {
      return res.status(404).json({ message: "Exam not found" });
    }
    if (!studentDoc) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!isFacultyAssignedToSubject(req.user, examDoc.subject)) {
      return res.status(403).json({
        message: "Forbidden: you can only enter marks for your own subjects",
      });
    }

    if (numericMarks < 0 || numericMarks > examDoc.maxMarks) {
      return res.status(400).json({
        message: `Marks obtained must be between 0 and ${examDoc.maxMarks}`,
      });
    }

    const existing = await Marks.findOne({ exam, student });

    // Always set markedBy from authenticated user, ignoring any client value
    const saved = await Marks.findOneAndUpdate(
      { exam, student },
      { exam, student, marksObtained: numericMarks, markedBy: req.user.name },
      { upsert: true, returnDocument: "after", runValidators: true }
    )
      .populate({
        path: "exam",
        select: "title date startTime maxMarks passMarks subject",
        populate: {
          path: "subject",
          select: "name code department semester credits",
        },
      })
      .populate("student", "name rollNo department semester");

    // Notify the student when their marks are recorded or updated
    const studentUser = await User.findOne({
      role: "student",
      profile: studentDoc._id,
    }).select("_id");
    if (studentUser) {
      await createNotifications([studentUser._id], {
        type: "marks",
        message: `Marks updated for ${examDoc.title} (${examDoc.subject?.code || "Exam"}): ${numericMarks}/${examDoc.maxMarks}`,
        link: "/marks",
      });
    }

    return res.status(existing ? 200 : 201).json(formatMarksResult(saved));
  } catch (err) {
    return handleMarksError(res, err);
  }
};

// GET /api/marks?exam=
const getMarks = async (req, res) => {
  try {
    const filter = {};
    if (req.query.exam) {
      if (!mongoose.Types.ObjectId.isValid(req.query.exam)) {
        return res.status(400).json({ message: "Invalid exam ID filter" });
      }
      if (req.user.role === "faculty") {
        const examDoc = await Exam.findById(req.query.exam).populate(
          "subject",
          "name code department semester faculty facultyName"
        );
        if (!examDoc) {
          return res.status(404).json({ message: "Exam not found" });
        }
        if (!isFacultyAssignedToSubject(req.user, examDoc.subject)) {
          return res.status(403).json({
            message: "Forbidden: you can only view marks for your own subjects",
          });
        }
      }
      filter.exam = req.query.exam;
    }

    let docs = await Marks.find(filter)
      .populate({
        path: "exam",
        select: "title date startTime maxMarks passMarks subject",
        populate: {
          path: "subject",
          select: "name code department semester credits faculty facultyName",
        },
      })
      .populate("student", "name rollNo department semester")
      .sort({ createdAt: -1 });

    if (req.user.role === "faculty" && !req.query.exam) {
      docs = docs.filter((doc) =>
        isFacultyAssignedToSubject(req.user, doc.exam?.subject)
      );
    }

    return res.status(200).json(docs.map(formatMarksResult));
  } catch (err) {
    return handleMarksError(res, err);
  }
};

// GET /api/marks/student/:studentId - All exam results and overall summary
const getStudentMarks = async (req, res) => {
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
        .json({ message: "Forbidden: you can only view your own results" });
    }

    const student = await Student.findById(studentId).select(
      "name rollNo department semester"
    );
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const docs = await Marks.find({ student: studentId }).populate({
      path: "exam",
      select: "title date startTime maxMarks passMarks subject",
      populate: {
        path: "subject",
        select: "name code department semester credits",
      },
    });

    const results = docs.filter((d) => d.exam).map(formatMarksResult);

    let totalObtained = 0;
    let totalMaxMarks = 0;
    let totalCredits = 0;
    let weightedPoints = 0;
    let allPassed = results.length > 0;

    for (const r of results) {
      totalObtained += r.marksObtained;
      totalMaxMarks += r.maxMarks;
      const credits = Number(r.exam?.subject?.credits) || 1;
      totalCredits += credits;
      weightedPoints += getGradePoints(r.grade) * credits;
      if (!r.passed) {
        allPassed = false;
      }
    }

    const overallPercentage =
      totalMaxMarks > 0
        ? Math.round((totalObtained / totalMaxMarks) * 10000) / 100
        : 0;
    const sgpa =
      totalCredits > 0
        ? Math.round((weightedPoints / totalCredits) * 100) / 100
        : 0;

    return res.status(200).json({
      student,
      summary: {
        examsCount: results.length,
        totalObtained,
        totalMaxMarks,
        overallPercentage,
        sgpa,
        grade: results.length > 0 ? calculateGrade(overallPercentage) : "-",
        overallStatus:
          results.length === 0 ? "No Results" : allPassed ? "Pass" : "Fail",
      },
      results,
    });
  } catch (err) {
    return handleMarksError(res, err);
  }
};

module.exports = {
  saveMarks,
  getMarks,
  getStudentMarks,
};
