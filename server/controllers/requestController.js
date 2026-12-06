const mongoose = require("mongoose");
const Request = require("../models/Request");
const Student = require("../models/Student");
const Subject = require("../models/Subject");
const User = require("../models/User");
const { isFacultyAssignedToSubject } = require("../middleware/auth");
const { createNotifications } = require("./notificationController");

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function sameDepartment(a, b) {
  return (
    String(a || "")
      .trim()
      .toLowerCase() ===
    String(b || "")
      .trim()
      .toLowerCase()
  );
}

function handleRequestError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid request ID" });
  }
  return res.status(500).json({ message: "Server error" });
}

async function validateRequestFields(body, studentDoc) {
  const { type, subject, fromDate, toDate, reason } = body || {};

  if (!type || !["leave", "reevaluation", "bonafide"].includes(type)) {
    return { error: "Request type must be leave, reevaluation, or bonafide" };
  }

  if (!reason || !String(reason).trim()) {
    return { error: "Reason is required" };
  }

  const cleanReason = String(reason).trim();

  if (type === "reevaluation") {
    if (!subject || !mongoose.Types.ObjectId.isValid(subject)) {
      return { error: "Valid subject ID is required for re-evaluation" };
    }
    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc) {
      return { notFound: "Subject not found" };
    }
    if (
      !sameDepartment(subjectDoc.department, studentDoc.department) ||
      Number(subjectDoc.semester) !== Number(studentDoc.semester)
    ) {
      return {
        forbidden:
          "Forbidden: you can only request re-evaluation for a subject in your department and semester",
      };
    }
    return {
      data: {
        type,
        subject: subjectDoc._id,
        fromDate: "",
        toDate: "",
        reason: cleanReason,
      },
    };
  }

  if (type === "leave") {
    const cleanFrom = String(fromDate || "").trim();
    const cleanTo = String(toDate || "").trim();
    if (!DATE_RE.test(cleanFrom) || !DATE_RE.test(cleanTo)) {
      return {
        error: "From date and To date are required in YYYY-MM-DD format",
      };
    }
    if (cleanTo < cleanFrom) {
      return { error: "To date cannot be earlier than From date" };
    }
    return {
      data: {
        type,
        subject: null,
        fromDate: cleanFrom,
        toDate: cleanTo,
        reason: cleanReason,
      },
    };
  }

  // bonafide
  return {
    data: {
      type,
      subject: null,
      fromDate: "",
      toDate: "",
      reason: cleanReason,
    },
  };
}

// GET /api/requests?status=
// Student: own only | Admin: all | Faculty: re-evaluation for assigned subjects only
const getRequests = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) {
      if (!["pending", "approved", "rejected"].includes(req.query.status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = req.query.status;
    }

    if (req.user.role === "student") {
      if (!req.user.profile) {
        return res.status(200).json([]);
      }
      filter.student = req.user.profile;
    }

    if (req.user.role === "faculty") {
      filter.type = "reevaluation";
    }

    let docs = await Request.find(filter)
      .populate("student", "name rollNo department semester")
      .populate("subject", "name code department semester faculty facultyName")
      .populate("decidedBy", "name role")
      .sort({ createdAt: -1 });

    if (req.user.role === "faculty") {
      docs = docs.filter((item) =>
        isFacultyAssignedToSubject(req.user, item.subject)
      );
    }

    return res.status(200).json(docs);
  } catch (err) {
    return handleRequestError(res, err);
  }
};

// POST /api/requests (Student only)
const createRequest = async (req, res) => {
  try {
    if (!req.user.profile) {
      return res
        .status(400)
        .json({ message: "Student profile is not linked to this account" });
    }

    const studentDoc = await Student.findById(req.user.profile).select(
      "name rollNo department semester"
    );
    if (!studentDoc) {
      return res.status(404).json({ message: "Student record not found" });
    }

    const result = await validateRequestFields(req.body, studentDoc);
    if (result.notFound) {
      return res.status(404).json({ message: result.notFound });
    }
    if (result.forbidden) {
      return res.status(403).json({ message: result.forbidden });
    }
    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    const created = await Request.create({
      student: studentDoc._id,
      ...result.data,
      status: "pending",
    });

    const populated = await Request.findById(created._id)
      .populate("student", "name rollNo department semester")
      .populate("subject", "name code department semester faculty facultyName");

    return res.status(201).json(populated);
  } catch (err) {
    return handleRequestError(res, err);
  }
};

// PUT /api/requests/:id (Student only - edit own request while still pending)
const updateRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const existing = await Request.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (String(existing.student) !== String(req.user.profile)) {
      return res.status(403).json({
        message: "Forbidden: you can only edit your own requests",
      });
    }

    if (existing.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Requests cannot be edited after a decision" });
    }

    const studentDoc = await Student.findById(req.user.profile).select(
      "department semester"
    );
    const result = await validateRequestFields(req.body, studentDoc);
    if (result.notFound) {
      return res.status(404).json({ message: result.notFound });
    }
    if (result.forbidden) {
      return res.status(403).json({ message: result.forbidden });
    }
    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    Object.assign(existing, result.data);
    await existing.save();

    const populated = await Request.findById(existing._id)
      .populate("student", "name rollNo department semester")
      .populate("subject", "name code department semester faculty facultyName");

    return res.status(200).json(populated);
  } catch (err) {
    return handleRequestError(res, err);
  }
};

// DELETE /api/requests/:id (Student only - cancel own request while pending)
const deleteRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const existing = await Request.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (String(existing.student) !== String(req.user.profile)) {
      return res.status(403).json({
        message: "Forbidden: you can only cancel your own requests",
      });
    }

    if (existing.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Only pending requests can be cancelled" });
    }

    await Request.findByIdAndDelete(existing._id);
    return res.status(200).json({ message: "Request cancelled successfully" });
  } catch (err) {
    return handleRequestError(res, err);
  }
};

// PUT /api/requests/:id/decide (Admin decides all; Faculty decides assigned re-evaluation only)
const decideRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid request ID" });
    }

    const { status, remarks } = req.body || {};
    if (!status || !["approved", "rejected"].includes(status)) {
      return res
        .status(400)
        .json({ message: "Decision status must be approved or rejected" });
    }

    const cleanRemarks = String(remarks || "").trim();
    if (status === "rejected" && !cleanRemarks) {
      return res
        .status(400)
        .json({ message: "Remarks are required when rejecting a request" });
    }

    const existing = await Request.findById(req.params.id).populate(
      "subject",
      "name code department semester faculty facultyName"
    );
    if (!existing) {
      return res.status(404).json({ message: "Request not found" });
    }

    // Faculty ownership check: only re-evaluation requests on their own assigned subjects
    if (req.user.role === "faculty") {
      if (existing.type !== "reevaluation") {
        return res.status(403).json({
          message: "Forbidden: faculty can only decide re-evaluation requests",
        });
      }
      if (!isFacultyAssignedToSubject(req.user, existing.subject)) {
        return res.status(403).json({
          message:
            "Forbidden: you can only decide re-evaluation requests for your own subjects",
        });
      }
    }

    if (existing.status !== "pending") {
      return res
        .status(400)
        .json({ message: "This request has already been decided" });
    }

    existing.status = status;
    existing.remarks = cleanRemarks;
    existing.decidedBy = req.user._id;
    existing.decidedAt = new Date();
    await existing.save();

    const populated = await Request.findById(existing._id)
      .populate("student", "name rollNo department semester")
      .populate("subject", "name code department semester faculty facultyName")
      .populate("decidedBy", "name role");

    // Notify the student when their request is decided
    const studentUser = await User.findOne({
      role: "student",
      profile: existing.student,
    }).select("_id");
    if (studentUser) {
      await createNotifications([studentUser._id], {
        type: "request",
        message: `Your ${existing.type} request was ${status}`,
        link: "/requests",
      });
    }

    return res.status(200).json(populated);
  } catch (err) {
    return handleRequestError(res, err);
  }
};

module.exports = {
  getRequests,
  createRequest,
  updateRequest,
  deleteRequest,
  decideRequest,
};
