const mongoose = require("mongoose");

const marksSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: [true, "Exam is required"],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student is required"],
    },
    marksObtained: {
      type: Number,
      required: [true, "Marks obtained are required"],
      min: [0, "Marks obtained cannot be negative"],
    },
  },
  { timestamps: true }
);

// One marks record per student per exam
marksSchema.index({ exam: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("Marks", marksSchema);
