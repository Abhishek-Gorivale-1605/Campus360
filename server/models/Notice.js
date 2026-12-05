const mongoose = require("mongoose");

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Notice title is required"],
      trim: true,
    },
    body: {
      type: String,
      required: [true, "Notice body is required"],
      trim: true,
    },
    audience: {
      type: {
        type: String,
        enum: {
          values: ["all", "department", "semester"],
          message: "Audience type must be all, department, or semester",
        },
        default: "all",
      },
      department: {
        type: String,
        trim: true,
        default: "",
      },
      semester: {
        type: Number,
        default: null,
      },
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Author is required"],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notice", noticeSchema);
