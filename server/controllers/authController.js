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

// POST /api/auth/register (public - creates or links Student profile and signs user in)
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

    // Reject if email is already used by any existing User
    const existingEmailUser = await User.findOne({ email: cleanEmail });
    if (existingEmailUser) {
      return res
        .status(400)
        .json({ message: "An account with this email already exists" });
    }

    // Never link a self-registration to an existing Student record; reject duplicate email or rollNo
    const existingStudentByRoll = await Student.findOne({ rollNo: cleanRollNo });
    if (existingStudentByRoll) {
      return res
        .status(400)
        .json({ message: "A student with this roll number already exists" });
    }

    const existingStudentByEmail = await Student.findOne({ email: cleanEmail });
    if (existingStudentByEmail) {
      return res
        .status(400)
        .json({ message: "A student with this email already exists" });
    }

    // Always create a brand-new Student record for self-registration
    const studentDoc = await Student.create({
      name: cleanName,
      rollNo: cleanRollNo,
      email: cleanEmail,
      department: cleanDepartment,
      semester: semNum,
      phone: cleanPhone,
    });

    const passwordHash = await bcrypt.hash(String(password), 10);

    const createdUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: "student",
      profile: studentDoc._id,
      profileModel: "Student",
    });

    const token = jwt.sign(
      { id: createdUser._id, role: createdUser.role },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(201).json({
      token,
      user: sanitizeUser(createdUser),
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

// GET /api/auth/me (authenticated user + linked profile details)
const getMe = async (req, res) => {
  try {
    let profileDetails = null;
    if (req.user.profile && req.user.profileModel === "Student") {
      profileDetails = await Student.findById(req.user.profile);
    } else if (req.user.profile && req.user.profileModel === "Faculty") {
      profileDetails = await Faculty.findById(req.user.profile);
    }
    return res.status(200).json({
      user: sanitizeUser(req.user),
      profileDetails,
    });
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/auth/me (authenticated user - update own phone number / name)
const updateMe = async (req, res) => {
  try {
    const { phone, name } = req.body || {};

    if (phone === undefined && name === undefined) {
      return res
        .status(400)
        .json({ message: "Provide phone or name to update" });
    }

    let cleanPhone;
    if (phone !== undefined) {
      cleanPhone = String(phone).trim();
      if (!/^\d{10}$/.test(cleanPhone)) {
        return res
          .status(400)
          .json({ message: "Phone number must be exactly 10 digits" });
      }
    }

    let cleanName;
    if (name !== undefined) {
      cleanName = String(name).trim();
      if (!cleanName) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
    }

    const user = await User.findById(req.user._id).select("-passwordHash");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (cleanName) {
      user.name = cleanName;
      await user.save();
    }

    const profileUpdates = {};
    if (cleanPhone !== undefined) profileUpdates.phone = cleanPhone;
    if (cleanName !== undefined) profileUpdates.name = cleanName;

    let profileDetails = null;
    if (user.profile && user.profileModel === "Student") {
      profileDetails = await Student.findByIdAndUpdate(
        user.profile,
        profileUpdates,
        { returnDocument: "after", runValidators: true }
      );
    } else if (user.profile && user.profileModel === "Faculty") {
      profileDetails = await Faculty.findByIdAndUpdate(
        user.profile,
        profileUpdates,
        { returnDocument: "after", runValidators: true }
      );
    }

    return res.status(200).json({
      message: "Profile updated",
      user: sanitizeUser(user),
      profileDetails,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(", ") });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/auth/change-password (authenticated user)
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required",
      });
    }

    if (String(newPassword).length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(
      String(currentPassword),
      user.passwordHash
    );
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();

    return res.status(200).json({ message: "Password updated successfully" });
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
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
  updateMe,
  changePassword,
  getAllUsers,
  createUser,
  deleteUser,
};
