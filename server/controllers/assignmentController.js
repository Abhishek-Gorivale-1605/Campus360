const mongoose = require("mongoose");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Subject = require("../models/Subject");
const Student = require("../models/Student");
const User = require("../models/User");
const { isFacultyAssignedToSubject } = require("../middleware/auth");
const { createNotifications } = require("./notificationController");

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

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

function handleAssignmentError(res, err) {
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }
  if (err.code === 11000) {
    return res
      .status(400)
      .json({ message: "You have already submitted this assignment" });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }
  return res.status(500).json({ message: "Server error" });
}

// GET /api/assignments
// Admin: all | Faculty: own subjects | Student: own department & semester + mySubmission
const getAssignments = async (req, res) => {
  try {
    let assignments = await Assignment.find()
      .populate(
        "subject",
        "name code department semester faculty facultyName"
      )
      .populate("createdBy", "name email role")
      .sort({ dueDate: 1, createdAt: -1 });

    if (req.user.role === "faculty") {
      assignments = assignments.filter((a) =>
        isFacultyAssignedToSubject(req.user, a.subject)
      );
    }

    if (req.user.role === "student") {
      if (!req.user.profile) {
        return res.status(200).json([]);
      }
      const student = await Student.findById(req.user.profile).select(
        "department semester"
      );
      if (!student) {
        return res.status(200).json([]);
      }

      assignments = assignments.filter(
        (a) =>
          a.subject &&
          sameDepartment(a.subject.department, student.department) &&
          Number(a.subject.semester) === Number(student.semester)
      );

      const mySubs = await Submission.find({
        student: student._id,
        assignment: { $in: assignments.map((a) => a._id) },
      });
      const subMap = new Map(
        mySubs.map((sub) => [String(sub.assignment), sub])
      );

      return res.status(200).json(
        assignments.map((a) => ({
          ...a.toObject(),
          mySubmission: subMap.get(String(a._id)) || null,
        }))
      );
    }

    // For faculty and admin, attach total submission counts per assignment
    const counts = await Submission.aggregate([
      { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
      { $group: { _id: "$assignment", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    return res.status(200).json(
      assignments.map((a) => ({
        ...a.toObject(),
        submissionCount: countMap.get(String(a._id)) || 0,
      }))
    );
  } catch (err) {
    return handleAssignmentError(res, err);
  }
};

// POST /api/assignments (Faculty only - for their own assigned subject)
const createAssignment = async (req, res) => {
  try {
    const { title, description, subject, dueDate } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Assignment title is required" });
    }
    if (!description || !String(description).trim()) {
      return res
        .status(400)
        .json({ message: "Assignment description is required" });
    }
    if (!subject || !mongoose.Types.ObjectId.isValid(subject)) {
      return res.status(400).json({ message: "Valid subject ID is required" });
    }
    if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(dueDate).trim())) {
      return res
        .status(400)
        .json({ message: "Due date is required in YYYY-MM-DD format" });
    }

    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (!isFacultyAssignedToSubject(req.user, subjectDoc)) {
      return res.status(403).json({
        message: "Forbidden: you can only create assignments for your own subjects",
      });
    }

    const created = await Assignment.create({
      title: String(title).trim(),
      description: String(description).trim(),
      subject: subjectDoc._id,
      dueDate: String(dueDate).trim(),
      createdBy: req.user._id,
    });

    const populated = await Assignment.findById(created._id)
      .populate("subject", "name code department semester faculty facultyName")
      .populate("createdBy", "name email role");

    // Notify students enrolled in this subject's department and semester
    const classStudents = await Student.find({
      semester: Number(subjectDoc.semester),
    }).select("_id department");
    const matchingStudentIds = classStudents
      .filter((s) => sameDepartment(s.department, subjectDoc.department))
      .map((s) => s._id);

    if (matchingStudentIds.length > 0) {
      const studentUsers = await User.find({
        role: "student",
        profile: { $in: matchingStudentIds },
      }).select("_id");
      await createNotifications(
        studentUsers.map((u) => u._id),
        {
          type: "assignment",
          message: `New assignment in ${subjectDoc.code}: ${populated.title} (due ${populated.dueDate})`,
          link: "/assignments",
        }
      );
    }

    return res.status(201).json({ ...populated.toObject(), submissionCount: 0 });
  } catch (err) {
    return handleAssignmentError(res, err);
  }
};

// PUT /api/assignments/:id (Faculty only - own subject)
const updateAssignment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid assignment ID" });
    }

    const existing = await Assignment.findById(req.params.id).populate(
      "subject",
      "name code department semester faculty facultyName"
    );
    if (!existing) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    if (!isFacultyAssignedToSubject(req.user, existing.subject)) {
      return res.status(403).json({
        message: "Forbidden: you can only edit assignments for your own subjects",
      });
    }

    const { title, description, subject, dueDate } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Assignment title is required" });
    }
    if (!description || !String(description).trim()) {
      return res
        .status(400)
        .json({ message: "Assignment description is required" });
    }
    if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(dueDate).trim())) {
      return res
        .status(400)
        .json({ message: "Due date is required in YYYY-MM-DD format" });
    }

    let nextSubjectId = existing.subject._id;
    if (subject && String(subject) !== String(existing.subject._id)) {
      if (!mongoose.Types.ObjectId.isValid(subject)) {
        return res.status(400).json({ message: "Invalid subject ID" });
      }
      const nextSubject = await Subject.findById(subject);
      if (!nextSubject) {
        return res.status(404).json({ message: "Subject not found" });
      }
      if (!isFacultyAssignedToSubject(req.user, nextSubject)) {
        return res.status(403).json({
          message:
            "Forbidden: you can only assign assignments to your own subjects",
        });
      }
      nextSubjectId = nextSubject._id;
    }

    existing.title = String(title).trim();
    existing.description = String(description).trim();
    existing.subject = nextSubjectId;
    existing.dueDate = String(dueDate).trim();
    await existing.save();

    const populated = await Assignment.findById(existing._id)
      .populate("subject", "name code department semester faculty facultyName")
      .populate("createdBy", "name email role");

    const count = await Submission.countDocuments({ assignment: existing._id });
    return res
      .status(200)
      .json({ ...populated.toObject(), submissionCount: count });
  } catch (err) {
    return handleAssignmentError(res, err);
  }
};

// DELETE /api/assignments/:id (Faculty only - own subject)
const deleteAssignment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid assignment ID" });
    }

    const existing = await Assignment.findById(req.params.id).populate(
      "subject",
      "name code department semester faculty facultyName"
    );
    if (!existing) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    if (!isFacultyAssignedToSubject(req.user, existing.subject)) {
      return res.status(403).json({
        message: "Forbidden: you can only delete assignments for your own subjects",
      });
    }

    await Submission.deleteMany({ assignment: existing._id });
    await Assignment.findByIdAndDelete(existing._id);

    return res.status(200).json({ message: "Assignment deleted successfully" });
  } catch (err) {
    return handleAssignmentError(res, err);
  }
};

// GET /api/assignments/:id/submissions (Admin or Faculty owning the subject)
const getAssignmentSubmissions = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid assignment ID" });
    }

    const assignment = await Assignment.findById(req.params.id).populate(
      "subject",
      "name code department semester faculty facultyName"
    );
    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    if (
      req.user.role === "faculty" &&
      !isFacultyAssignedToSubject(req.user, assignment.subject)
    ) {
      return res.status(403).json({
        message:
          "Forbidden: you can only view submissions for your own subjects",
      });
    }

    const submissions = await Submission.find({ assignment: assignment._id })
      .populate("student", "name rollNo department semester")
      .sort({ submittedAt: -1 });

    return res.status(200).json(submissions);
  } catch (err) {
    return handleAssignmentError(res, err);
  }
};

// POST /api/assignments/:id/submit (Student only - own class assignment)
const submitAssignment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid assignment ID" });
    }
    if (!req.user.profile) {
      return res
        .status(400)
        .json({ message: "Student profile is not linked to this account" });
    }

    const [assignment, student] = await Promise.all([
      Assignment.findById(req.params.id).populate(
        "subject",
        "name code department semester"
      ),
      Student.findById(req.user.profile).select("name rollNo department semester"),
    ]);

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }
    if (!student) {
      return res.status(404).json({ message: "Student record not found" });
    }

    if (
      !assignment.subject ||
      !sameDepartment(assignment.subject.department, student.department) ||
      Number(assignment.subject.semester) !== Number(student.semester)
    ) {
      return res.status(403).json({
        message:
          "Forbidden: you can only submit assignments for your department and semester",
      });
    }

    const cleanAnswer = String(req.body?.answerText || "").trim();
    const cleanLink = String(req.body?.link || "").trim();

    if (!cleanAnswer && !cleanLink) {
      return res
        .status(400)
        .json({ message: "Enter an answer or provide a submission link" });
    }
    if (cleanLink && !/^https?:\/\/\S+$/i.test(cleanLink)) {
      return res
        .status(400)
        .json({ message: "Submission link must start with http:// or https://" });
    }

    const todayStr = getTodayDateString();
    const isAfterDue = todayStr > assignment.dueDate;

    const existing = await Submission.findOne({
      assignment: assignment._id,
      student: student._id,
    });

    if (existing) {
      if (isAfterDue) {
        return res.status(400).json({
          message:
            "Due date has passed; resubmissions are only allowed on or before the due date",
        });
      }

      existing.answerText = cleanAnswer;
      existing.link = cleanLink;
      existing.submittedAt = new Date();
      existing.isLate = false;
      existing.status = "submitted";
      existing.remarks = "";
      await existing.save();

      return res.status(200).json(existing);
    }

    const created = await Submission.create({
      assignment: assignment._id,
      student: student._id,
      answerText: cleanAnswer,
      link: cleanLink,
      submittedAt: new Date(),
      isLate: isAfterDue,
      status: "submitted",
      remarks: "",
    });

    return res.status(201).json(created);
  } catch (err) {
    return handleAssignmentError(res, err);
  }
};

// PUT /api/assignments/submissions/:submissionId/review (Faculty only - own subject)
const reviewSubmission = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.submissionId)) {
      return res.status(400).json({ message: "Invalid submission ID" });
    }

    const submission = await Submission.findById(req.params.submissionId)
      .populate({
        path: "assignment",
        select: "title dueDate subject",
        populate: {
          path: "subject",
          select: "name code department semester faculty facultyName",
        },
      })
      .populate("student", "name rollNo department semester");

    if (!submission || !submission.assignment) {
      return res.status(404).json({ message: "Submission not found" });
    }

    if (
      !isFacultyAssignedToSubject(req.user, submission.assignment.subject)
    ) {
      return res.status(403).json({
        message:
          "Forbidden: you can only review submissions for your own subjects",
      });
    }

    const cleanRemarks = String(req.body?.remarks || "").trim();
    if (!cleanRemarks) {
      return res
        .status(400)
        .json({ message: "Enter review remarks before saving" });
    }

    submission.status = "reviewed";
    submission.remarks = cleanRemarks;
    await submission.save();

    // Notify the student that their submission was reviewed
    const studentUser = await User.findOne({
      role: "student",
      profile: submission.student._id,
    }).select("_id");
    if (studentUser) {
      await createNotifications([studentUser._id], {
        type: "assignment",
        message: `Submission reviewed for ${submission.assignment.title} (${submission.assignment.subject?.code || ""})`,
        link: "/assignments",
      });
    }

    return res.status(200).json(submission);
  } catch (err) {
    return handleAssignmentError(res, err);
  }
};

module.exports = {
  getAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  getAssignmentSubmissions,
  submitAssignment,
  reviewSubmission,
};
