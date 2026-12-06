const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student is required"],
    },
    type: {
      type: String,
      enum: {
        values: ["leave", "reevaluation", "bonafide"],
        message: "Type must be leave, reevaluation, or bonafide",
      },
      required: [true, "Request type is required"],
    },
    // Used only for re-evaluation requests
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      default: null,
    },
    // Used only for leave requests (YYYY-MM-DD)
    fromDate: {
      type: String,
      trim: true,
      default: "",
    },
    toDate: {
      type: String,
      trim: true,
      default: "",
    },
    reason: {
      type: String,
      required: [true, "Reason is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "approved", "rejected"],
        message: "Status must be pending, approved, or rejected",
      },
      default: "pending",
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    decidedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Request", requestSchema);
