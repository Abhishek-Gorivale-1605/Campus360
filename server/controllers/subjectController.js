const mongoose = require("mongoose");
const Subject = require("../models/Subject");

function handleSubjectError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    return res.status(400).json({ message: `A subject with this ${field} already exists` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid subject ID" });
  }

  return res.status(500).json({ message: "Server error" });
}

// GET /api/subjects (supports optional ?department=...&semester=... filters)
const getAllSubjects = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) {
      filter.department = req.query.department.trim();
    }
    if (req.query.semester) {
      const sem = Number(req.query.semester);
      if (!Number.isInteger(sem) || sem < 1 || sem > 8) {
        return res.status(400).json({ message: "Semester filter must be between 1 and 8" });
      }
      filter.semester = sem;
    }

    const subjects = await Subject.find(filter).sort({ createdAt: -1 });
    return res.status(200).json(subjects);
  } catch (err) {
    return handleSubjectError(res, err);
  }
};

// GET /api/subjects/:id
const getSubjectById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid subject ID" });
    }

    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    return res.status(200).json(subject);
  } catch (err) {
    return handleSubjectError(res, err);
  }
};

// POST /api/subjects
const createSubject = async (req, res) => {
  try {
    const { name, code, department, semester, credits, facultyName } =
      req.body || {};
    const subject = await Subject.create({
      name,
      code,
      department,
      semester,
      credits,
      facultyName,
    });

    return res.status(201).json(subject);
  } catch (err) {
    return handleSubjectError(res, err);
  }
};

// PUT /api/subjects/:id
const updateSubject = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid subject ID" });
    }

    const { name, code, department, semester, credits, facultyName } =
      req.body || {};
    const subject = await Subject.findByIdAndUpdate(
      req.params.id,
      { name, code, department, semester, credits, facultyName },
      { returnDocument: "after", runValidators: true }
    );

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    return res.status(200).json(subject);
  } catch (err) {
    return handleSubjectError(res, err);
  }
};

// DELETE /api/subjects/:id
const deleteSubject = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid subject ID" });
    }

    const subject = await Subject.findByIdAndDelete(req.params.id);
    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    return res.status(200).json({ message: "Subject deleted successfully" });
  } catch (err) {
    return handleSubjectError(res, err);
  }
};

module.exports = {
  getAllSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
};
