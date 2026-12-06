const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
    },
    // Excluded from default queries so password hashes are never leaked
    passwordHash: {
      type: String,
      required: [true, "Password hash is required"],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ["admin", "faculty", "student"],
        message: "Role must be admin, faculty, or student",
      },
      required: [true, "Role is required"],
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "approved", "rejected"],
        message: "Status must be pending, approved, or rejected",
      },
      default: "approved",
    },
    // Stores student details while a self-registration awaits admin approval
    registration: {
      rollNo: {
        type: String,
        trim: true,
      },
      department: {
        type: String,
        trim: true,
      },
      semester: {
        type: Number,
      },
      phone: {
        type: String,
        trim: true,
      },
    },
    // Links a student or faculty user account to their profile document
    profile: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "profileModel",
      default: null,
    },
    profileModel: {
      type: String,
      enum: ["Student", "Faculty"],
      default: undefined,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
