const express = require("express");
const {
  getAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  getAssignmentSubmissions,
  submitAssignment,
  reviewSubmission,
} = require("../controllers/assignmentController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Register specific routes before parameterized /:id routes
router.get("/", protect, getAssignments);
router.post("/", protect, authorize("faculty"), createAssignment);
router.put(
  "/submissions/:submissionId/review",
  protect,
  authorize("faculty"),
  reviewSubmission
);
router.get(
  "/:id/submissions",
  protect,
  authorize("admin", "faculty"),
  getAssignmentSubmissions
);
router.post("/:id/submit", protect, authorize("student"), submitAssignment);
router.put("/:id", protect, authorize("faculty"), updateAssignment);
router.delete("/:id", protect, authorize("faculty"), deleteAssignment);

module.exports = router;
