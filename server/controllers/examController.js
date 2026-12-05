const mongoose = require("mongoose");
const Exam = require("../models/Exam");
const Marks = require("../models/Marks");
const Subject = require("../models/Subject");

function handleExamError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  return res.status(500).json({ message: "Server error" });
}

// GET /api/exams (optional ?subject=&department=&semester=)
const getAllExams = async (req, res) => {
  try {
    const filter = {};
    if (req.query.subject) {
      if (!mongoose.Types.ObjectId.isValid(req.query.subject)) {
        return res.status(400).json({ message: "Invalid subject ID filter" });
      }
      filter.subject = req.query.subject;
    }

    let exams = await Exam.find(filter)
      .populate("subject", "name code department semester credits")
      .sort({ date: 1, startTime: 1 });

    if (req.query.department) {
      const dept = req.query.department.trim();
      exams = exams.filter((e) => e.subject && e.subject.department === dept);
    }

    if (req.query.semester) {
      const sem = Number(req.query.semester);
      if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
        return res
          .status(400)
          .json({ message: "Semester filter must be between 1 and 8" });
      }
      exams = exams.filter(
        (e) => e.subject && Number(e.subject.semester) === sem
      );
    }

    return res.status(200).json(exams);
  } catch (err) {
    return handleExamError(res, err);
  }
};

// GET /api/exams/:id
const getExamById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid exam ID" });
    }

    const exam = await Exam.findById(req.params.id).populate(
      "subject",
      "name code department semester credits"
    );
    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }

    return res.status(200).json(exam);
  } catch (err) {
    return handleExamError(res, err);
  }
};

// POST /api/exams
const createExam = async (req, res) => {
  try {
    const {
      title,
      subject,
      date,
      startTime,
      durationMinutes,
      maxMarks,
      passMarks,
    } = req.body || {};

    if (!subject || !mongoose.Types.ObjectId.isValid(subject)) {
      return res.status(400).json({ message: "Valid subject ID is required" });
    }

    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (Number(passMarks) > Number(maxMarks)) {
      return res
        .status(400)
        .json({ message: "Passing marks cannot exceed maximum marks" });
    }

    const created = await Exam.create({
      title,
      subject,
      date,
      startTime,
      durationMinutes,
      maxMarks,
      passMarks,
    });

    const populated = await created.populate(
      "subject",
      "name code department semester credits"
    );
    return res.status(201).json(populated);
  } catch (err) {
    return handleExamError(res, err);
  }
};

// PUT /api/exams/:id
const updateExam = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid exam ID" });
    }

    const {
      title,
      subject,
      date,
      startTime,
      durationMinutes,
      maxMarks,
      passMarks,
    } = req.body || {};

    if (!subject || !mongoose.Types.ObjectId.isValid(subject)) {
      return res.status(400).json({ message: "Valid subject ID is required" });
    }

    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (Number(passMarks) > Number(maxMarks)) {
      return res
        .status(400)
        .json({ message: "Passing marks cannot exceed maximum marks" });
    }

    const updated = await Exam.findByIdAndUpdate(
      req.params.id,
      {
        title,
        subject,
        date,
        startTime,
        durationMinutes,
        maxMarks,
        passMarks,
      },
      { returnDocument: "after", runValidators: true }
    ).populate("subject", "name code department semester credits");

    if (!updated) {
      return res.status(404).json({ message: "Exam not found" });
    }

    return res.status(200).json(updated);
  } catch (err) {
    return handleExamError(res, err);
  }
};

// DELETE /api/exams/:id
const deleteExam = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid exam ID" });
    }

    const deleted = await Exam.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Exam not found" });
    }

    // Remove orphaned marks records linked to the deleted exam
    await Marks.deleteMany({ exam: req.params.id });

    return res.status(200).json({ message: "Exam deleted successfully" });
  } catch (err) {
    return handleExamError(res, err);
  }
};

module.exports = {
  getAllExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
};
