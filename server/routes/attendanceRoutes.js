const express = require("express");
const {
  markAttendance,
  getAttendance,
  getStudentAttendance,
  getSubjectSummary,
} = require("../controllers/attendanceController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, authorize("admin", "faculty"), markAttendance);
router.get("/", protect, authorize("admin", "faculty"), getAttendance);
router.get(
  "/summary",
  protect,
  authorize("admin", "faculty"),
  getSubjectSummary
);
router.get(
  "/student/:studentId",
  protect,
  authorize("admin", "faculty", "student"),
  getStudentAttendance
);

module.exports = router;
