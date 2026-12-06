const mongoose = require("mongoose");
const Notice = require("../models/Notice");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const User = require("../models/User");
const { createNotifications } = require("./notificationController");

function handleNoticeError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid notice ID" });
  }

  return res.status(500).json({ message: "Server error" });
}

function validateAndBuildAudience(rawAudience = {}) {
  const type = rawAudience.type || "all";
  if (!["all", "department", "semester"].includes(type)) {
    return { error: "Audience type must be all, department, or semester" };
  }

  const department = rawAudience.department
    ? String(rawAudience.department).trim()
    : "";

  if (type === "department" && !department) {
    return { error: "Department is required for department notices" };
  }

  let semester = null;
  if (type === "semester") {
    const semNum = Number(rawAudience.semester);
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      return { error: "Semester must be a whole number from 1 to 8" };
    }
    semester = semNum;
  }

  return {
    audience: {
      type,
      department: type === "all" ? "" : department,
      semester,
    },
  };
}

// GET /api/notices - Filtered by audience for students, newest first
const getAllNotices = async (req, res) => {
  try {
    let notices = await Notice.find()
      .populate("postedBy", "name role email")
      .sort({ createdAt: -1 });

    if (req.user?.role === "student") {
      let student = null;
      if (req.user.profile) {
        student = await Student.findById(req.user.profile).select(
          "department semester"
        );
      }

      notices = notices.filter((notice) => {
        const aud = notice.audience || { type: "all" };
        if (aud.type === "all") return true;
        if (!student) return false;

        if (aud.type === "department") {
          return aud.department === student.department;
        }

        if (aud.type === "semester") {
          const matchesSem = Number(aud.semester) === Number(student.semester);
          const matchesDept =
            !aud.department || aud.department === student.department;
          return matchesSem && matchesDept;
        }

        return false;
      });
    }

    return res.status(200).json(notices);
  } catch (err) {
    return handleNoticeError(res, err);
  }
};

// GET /api/notices/:id
const getNoticeById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const notice = await Notice.findById(req.params.id).populate(
      "postedBy",
      "name role email"
    );
    if (!notice) {
      return res.status(404).json({ message: "Notice not found" });
    }

    return res.status(200).json(notice);
  } catch (err) {
    return handleNoticeError(res, err);
  }
};

// POST /api/notices (Admin & Faculty)
const createNotice = async (req, res) => {
  try {
    const { title, body, audience } = req.body || {};
    const { error, audience: cleanAudience } = validateAndBuildAudience(
      audience
    );
    if (error) {
      return res.status(400).json({ message: error });
    }

    const created = await Notice.create({
      title,
      body,
      audience: cleanAudience,
      postedBy: req.user._id,
    });

    const populated = await created.populate("postedBy", "name role email");

    // Create notifications for users in the notice audience (excluding author)
    let targetUserIds = [];
    if (cleanAudience.type === "all") {
      const users = await User.find({ _id: { $ne: req.user._id } }).select(
        "_id"
      );
      targetUserIds = users.map((u) => u._id);
    } else if (cleanAudience.type === "department") {
      const [students, facultyMembers] = await Promise.all([
        Student.find({ department: cleanAudience.department }).select("_id"),
        Faculty.find({ department: cleanAudience.department }).select("_id"),
      ]);
      const profileIds = [
        ...students.map((s) => s._id),
        ...facultyMembers.map((f) => f._id),
      ];
      if (profileIds.length > 0) {
        const users = await User.find({
          _id: { $ne: req.user._id },
          profile: { $in: profileIds },
        }).select("_id");
        targetUserIds = users.map((u) => u._id);
      }
    } else if (cleanAudience.type === "semester") {
      const studentFilter = { semester: Number(cleanAudience.semester) };
      if (cleanAudience.department) {
        studentFilter.department = cleanAudience.department;
      }
      const students = await Student.find(studentFilter).select("_id");
      if (students.length > 0) {
        const users = await User.find({
          _id: { $ne: req.user._id },
          role: "student",
          profile: { $in: students.map((s) => s._id) },
        }).select("_id");
        targetUserIds = users.map((u) => u._id);
      }
    }

    await createNotifications(targetUserIds, {
      type: "notice",
      message: `New notice: ${populated.title}`,
      link: "/notices",
    });

    return res.status(201).json(populated);
  } catch (err) {
    return handleNoticeError(res, err);
  }
};

// PUT /api/notices/:id (Admin & Faculty)
const updateNotice = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const { title, body, audience } = req.body || {};
    const { error, audience: cleanAudience } = validateAndBuildAudience(
      audience
    );
    if (error) {
      return res.status(400).json({ message: error });
    }

    const updated = await Notice.findByIdAndUpdate(
      req.params.id,
      { title, body, audience: cleanAudience },
      { returnDocument: "after", runValidators: true }
    ).populate("postedBy", "name role email");

    if (!updated) {
      return res.status(404).json({ message: "Notice not found" });
    }

    return res.status(200).json(updated);
  } catch (err) {
    return handleNoticeError(res, err);
  }
};

// DELETE /api/notices/:id (Admin & Faculty)
const deleteNotice = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }

    const deleted = await Notice.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Notice not found" });
    }

    return res.status(200).json({ message: "Notice deleted successfully" });
  } catch (err) {
    return handleNoticeError(res, err);
  }
};

module.exports = {
  getAllNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
};
