const mongoose = require("mongoose");
const Student = require("../models/Student");

// Convert Mongoose / MongoDB errors into clean HTTP status codes and messages
function handleStudentError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  // MongoDB unique index violation (e.g. duplicate rollNo or email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    return res.status(400).json({ message: `A student with this ${field} already exists` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  return res.status(500).json({ message: "Server error" });
}

// GET /api/students (supports optional ?department=...&semester=... filters)
const getAllStudents = async (req, res) => {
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

    const students = await Student.find(filter).sort({ createdAt: -1 });
    return res.status(200).json(students);
  } catch (err) {
    return handleStudentError(res, err);
  }
};

// GET /api/students/:id
const getStudentById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    if (
      req.user?.role === "student" &&
      String(req.user.profile) !== String(req.params.id)
    ) {
      return res
        .status(403)
        .json({ message: "Forbidden: you can only view your own profile" });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(student);
  } catch (err) {
    return handleStudentError(res, err);
  }
};

// POST /api/students
const createStudent = async (req, res) => {
  try {
    const { name, rollNo, email, department, semester, phone } = req.body || {};
    const student = await Student.create({
      name,
      rollNo,
      email,
      department,
      semester,
      phone,
    });

    return res.status(201).json(student);
  } catch (err) {
    return handleStudentError(res, err);
  }
};

// PUT /api/students/:id
const updateStudent = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const { name, rollNo, email, department, semester, phone } = req.body || {};
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { name, rollNo, email, department, semester, phone },
      { returnDocument: "after", runValidators: true }
    );

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(student);
  } catch (err) {
    return handleStudentError(res, err);
  }
};

// DELETE /api/students/:id
const deleteStudent = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json({ message: "Student deleted successfully" });
  } catch (err) {
    return handleStudentError(res, err);
  }
};

module.exports = {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
