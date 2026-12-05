const mongoose = require("mongoose");
const Department = require("../models/Department");

function handleDepartmentError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    return res
      .status(400)
      .json({ message: `A department with this ${field} already exists` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid department ID" });
  }

  return res.status(500).json({ message: "Server error" });
}

// GET /api/departments
const getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    return res.status(200).json(departments);
  } catch (err) {
    return handleDepartmentError(res, err);
  }
};

// GET /api/departments/:id
const getDepartmentById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid department ID" });
    }

    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    return res.status(200).json(department);
  } catch (err) {
    return handleDepartmentError(res, err);
  }
};

// POST /api/departments
const createDepartment = async (req, res) => {
  try {
    const { name, code } = req.body || {};
    const department = await Department.create({ name, code });
    return res.status(201).json(department);
  } catch (err) {
    return handleDepartmentError(res, err);
  }
};

// PUT /api/departments/:id
const updateDepartment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid department ID" });
    }

    const { name, code } = req.body || {};
    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { name, code },
      { returnDocument: "after", runValidators: true }
    );

    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    return res.status(200).json(department);
  } catch (err) {
    return handleDepartmentError(res, err);
  }
};

// DELETE /api/departments/:id
const deleteDepartment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid department ID" });
    }

    const department = await Department.findByIdAndDelete(req.params.id);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    return res.status(200).json({ message: "Department deleted successfully" });
  } catch (err) {
    return handleDepartmentError(res, err);
  }
};

module.exports = {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
