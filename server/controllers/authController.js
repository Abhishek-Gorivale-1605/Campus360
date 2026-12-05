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
    profile: user.profile || null,
    profileModel: user.profileModel || null,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register (public - student self-registration only)
const registerStudent = async (req, res) => {
  let createdStudent = null;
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

    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanRollNo = String(rollNo).trim();

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "An account with this email already exists" });
    }

    // Reuse an unlinked Student record if both rollNo and email match; otherwise create one
    let studentDoc = await Student.findOne({
      rollNo: cleanRollNo,
      email: cleanEmail,
    });

    if (studentDoc) {
      const linkedUser = await User.findOne({ profile: studentDoc._id });
      if (linkedUser) {
        return res.status(400).json({
          message: "This student profile already has a registered account",
        });
      }
    } else {
      createdStudent = await Student.create({
        name: String(name).trim(),
        rollNo: cleanRollNo,
        email: cleanEmail,
        department: String(department).trim(),
        semester: Number(semester),
        phone: String(phone).trim(),
      });
      studentDoc = createdStudent;
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    // Role is strictly fixed to "student" on public registration
    const user = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      passwordHash,
      role: "student",
      profile: studentDoc._id,
      profileModel: "Student",
    });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (createdStudent) {
      await Student.findByIdAndDelete(createdStudent._id).catch(() => {});
    }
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
    const users = await User.find().select("-passwordHash").sort({ createdAt: -1 });
    return res.status(200).json(users.map(sanitizeUser));
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/users (admin only - create faculty, student, or admin accounts)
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

module.exports = {
  registerStudent,
  login,
  getMe,
  getAllUsers,
  createUser,
  deleteUser,
};
