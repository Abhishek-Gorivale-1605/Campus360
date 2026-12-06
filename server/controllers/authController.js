const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const { JWT_SECRET } = require("../middleware/auth");

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status || "approved",
    registration: user.registration || null,
    profile: user.profile || null,
    profileModel: user.profileModel || null,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register (public - saves a pending student registration)
const registerStudent = async (req, res) => {
  try {
    const { name, rollNo, email, department, semester, phone, password } =
      req.body || {};

    if (
      !name ||
      !rollNo ||
      !email ||
      !department ||
      semester === undefined ||
      semester === null ||
      String(semester).trim() === "" ||
      !phone ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Name, roll number, email, department, semester, phone, and password are required",
      });
    }

    const cleanName = String(name).trim();
    const cleanRollNo = String(rollNo).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanDepartment = String(department).trim();
    const cleanPhone = String(phone).trim();
    const semNum = Number(semester);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: "Please enter a valid email" });
    }

    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      return res
        .status(400)
        .json({ message: "Semester must be a whole number between 1 and 8" });
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res
        .status(400)
        .json({ message: "Phone number must be exactly 10 digits" });
    }

    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    // Reject if email or rollNo is already used by any existing User (including pending)
    const existingEmailUser = await User.findOne({ email: cleanEmail });
    if (existingEmailUser) {
      return res
        .status(400)
        .json({ message: "An account with this email already exists" });
    }

    const existingRollUser = await User.findOne({
      "registration.rollNo": cleanRollNo,
    });
    if (existingRollUser) {
      return res
        .status(400)
        .json({ message: "A registration with this roll number already exists" });
    }

    // Check existing Student records: allow only an unlinked match with both same rollNo and email
    const conflictingStudents = await Student.find({
      $or: [{ rollNo: cleanRollNo }, { email: cleanEmail }],
    });

    for (const studentDoc of conflictingStudents) {
      const linkedUser = await User.findOne({ profile: studentDoc._id });
      if (linkedUser) {
        return res.status(400).json({
          message: "A student with this roll number or email is already registered",
        });
      }
      if (
        studentDoc.rollNo !== cleanRollNo ||
        studentDoc.email !== cleanEmail
      ) {
        return res.status(400).json({
          message:
            studentDoc.rollNo === cleanRollNo
              ? "A student with this roll number already exists"
              : "A student with this email already exists",
        });
      }
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: "student",
      status: "pending",
      registration: {
        rollNo: cleanRollNo,
        department: cleanDepartment,
        semester: semNum,
        phone: cleanPhone,
      },
      profile: null,
    });

    return res.status(201).json({
      message: "Registration submitted. Please wait for admin approval.",
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(", ") });
    }
    if (err.code === 11000) {
      const field =
        Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
      return res
        .status(400)
        .json({ message: `An account with this ${field} already exists` });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/login (public)
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const status = user.status || "approved";
    if (status === "pending") {
      return res
        .status(403)
        .json({ message: "Your registration is pending approval" });
    }
    if (status === "rejected") {
      return res
        .status(403)
        .json({ message: "Your registration was rejected" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      token,
      user: sanitizeUser(user),
    });
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// GET /api/auth/me (authenticated user)
const getMe = async (req, res) => {
  return res.status(200).json({ user: sanitizeUser(req.user) });
};

// GET /api/auth/users (admin only)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-passwordHash")
      .sort({ createdAt: -1 });
    return res.status(200).json(users.map(sanitizeUser));
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/users (admin only - create approved faculty, student, or admin accounts)
const createUser = async (req, res) => {
  try {
    const { name, email, password, role, profile } = req.body || {};

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: "Name, email, password, and role are required",
      });
    }

    if (!["admin", "faculty", "student"].includes(role)) {
      return res
        .status(400)
        .json({ message: "Role must be admin, faculty, or student" });
    }

    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    let profileId = null;
    let profileModel;

    if (role === "student" && profile) {
      if (!mongoose.Types.ObjectId.isValid(profile)) {
        return res.status(400).json({ message: "Invalid student profile ID" });
      }
      const studentDoc = await Student.findById(profile);
      if (!studentDoc) {
        return res.status(404).json({ message: "Linked student not found" });
      }
      profileId = studentDoc._id;
      profileModel = "Student";
    } else if (role === "faculty" && profile) {
      if (!mongoose.Types.ObjectId.isValid(profile)) {
        return res.status(400).json({ message: "Invalid faculty profile ID" });
      }
      const facultyDoc = await Faculty.findById(profile);
      if (!facultyDoc) {
        return res.status(404).json({ message: "Linked faculty not found" });
      }
      profileId = facultyDoc._id;
      profileModel = "Faculty";
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const created = await User.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      passwordHash,
      role,
      status: "approved",
      profile: profileId,
      profileModel,
    });

    return res.status(201).json(sanitizeUser(created));
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(", ") });
    }
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ message: "A user with this email already exists" });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/auth/users/:id (admin only)
const deleteUser = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (String(req.user._id) === String(req.params.id)) {
      return res
        .status(400)
        .json({ message: "You cannot delete your own logged-in account" });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ message: "User deleted successfully" });
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// GET /api/auth/requests (admin only - list pending student registrations)
const getPendingRequests = async (req, res) => {
  try {
    const pendingUsers = await User.find({ status: "pending" })
      .select("-passwordHash")
      .sort({ createdAt: -1 });
    return res.status(200).json(pendingUsers.map(sanitizeUser));
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/auth/requests/:id/approve (admin only)
const approveRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const user = await User.findById(req.params.id).select("-passwordHash");
    if (!user) {
      return res.status(404).json({ message: "Registration request not found" });
    }

    if (user.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Only pending requests can be approved" });
    }

    const reg = user.registration || {};
    if (!reg.rollNo || !reg.department || !reg.semester || !reg.phone) {
      return res
        .status(400)
        .json({ message: "Registration details are incomplete" });
    }

    // Link existing Student with matching rollNo+email, or create a new Student record
    let studentDoc = await Student.findOne({
      rollNo: reg.rollNo,
      email: user.email,
    });

    if (studentDoc) {
      const existingOwner = await User.findOne({
        profile: studentDoc._id,
        _id: { $ne: user._id },
      });
      if (existingOwner) {
        return res.status(400).json({
          message: "This student profile is already linked to another user",
        });
      }
    } else {
      studentDoc = await Student.create({
        name: user.name,
        rollNo: reg.rollNo,
        email: user.email,
        department: reg.department,
        semester: reg.semester,
        phone: reg.phone,
      });
    }

    user.status = "approved";
    user.profile = studentDoc._id;
    user.profileModel = "Student";
    user.registration = undefined;
    await user.save();

    return res.status(200).json({
      message: "Registration approved",
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(", ") });
    }
    if (err.code === 11000) {
      const field =
        Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
      return res
        .status(400)
        .json({ message: `A student with this ${field} already exists` });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/auth/requests/:id/reject (admin only)
const rejectRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const user = await User.findById(req.params.id).select("-passwordHash");
    if (!user) {
      return res.status(404).json({ message: "Registration request not found" });
    }

    if (user.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Only pending requests can be rejected" });
    }

    user.status = "rejected";
    await user.save();

    return res.status(200).json({
      message: "Registration rejected",
      user: sanitizeUser(user),
    });
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  registerStudent,
  login,
  getMe,
  getAllUsers,
  createUser,
  deleteUser,
  getPendingRequests,
  approveRequest,
  rejectRequest,
};
