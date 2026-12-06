const mongoose = require("mongoose");

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const timetableEntrySchema = new mongoose.Schema(
  {
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    semester: {
      type: Number,
      required: [true, "Semester is required"],
      min: [1, "Semester must be between 1 and 8"],
      max: [8, "Semester must be between 1 and 8"],
    },
    day: {
      type: String,
      enum: {
        values: DAYS,
        message: "Day must be between Mon and Sat",
      },
      required: [true, "Day is required"],
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      trim: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Start time must be in HH:MM format"],
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      trim: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "End time must be in HH:MM format"],
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: [true, "Subject is required"],
    },
    room: {
      type: String,
      required: [true, "Room is required"],
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TimetableEntry", timetableEntrySchema);
