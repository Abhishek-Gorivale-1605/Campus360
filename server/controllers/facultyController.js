const mongoose = require("mongoose");
const Faculty = require("../models/Faculty");

function handleFacultyError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    return res
      .status(400)
      .json({ message: `A faculty member with this ${field} already exists` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid faculty ID" });
  }

  return res.status(500).json({ message: "Server error" });
}

// GET /api/faculty (supports optional ?department=...)
const getAllFaculty = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) {
      filter.department = req.query.department.trim();
    }

    const faculty = await Faculty.find(filter).sort({ createdAt: -1 });
    return res.status(200).json(faculty);
  } catch (err) {
    return handleFacultyError(res, err);
  }
};

// GET /api/faculty/:id
const getFacultyById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid faculty ID" });
    }

    const member = await Faculty.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: "Faculty member not found" });
    }

    return res.status(200).json(member);
  } catch (err) {
    return handleFacultyError(res, err);
  }
};

// POST /api/faculty
const createFaculty = async (req, res) => {
  try {
    const { name, email, department, designation, phone } = req.body || {};
    const member = await Faculty.create({
      name,
      email,
      department,
      designation,
      phone,
    });

    return res.status(201).json(member);
  } catch (err) {
    return handleFacultyError(res, err);
  }
};

// PUT /api/faculty/:id
const updateFaculty = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid faculty ID" });
    }

    const { name, email, department, designation, phone } = req.body || {};
    const member = await Faculty.findByIdAndUpdate(
      req.params.id,
      { name, email, department, designation, phone },
      { returnDocument: "after", runValidators: true }
    );

    if (!member) {
      return res.status(404).json({ message: "Faculty member not found" });
    }

    return res.status(200).json(member);
  } catch (err) {
    return handleFacultyError(res, err);
  }
};

// DELETE /api/faculty/:id
const deleteFaculty = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid faculty ID" });
    }

    const member = await Faculty.findByIdAndDelete(req.params.id);
    if (!member) {
      return res.status(404).json({ message: "Faculty member not found" });
    }

    return res
      .status(200)
      .json({ message: "Faculty member deleted successfully" });
  } catch (err) {
    return handleFacultyError(res, err);
  }
};

module.exports = {
  getAllFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
};
