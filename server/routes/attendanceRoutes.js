const express = require("express");
const {
  markAttendance,
  getAttendance,
  getStudentAttendance,
  getSubjectSummary,
} = require("../controllers/attendanceController");

const router = express.Router();

router.post("/", markAttendance);
router.get("/", getAttendance);
router.get("/summary", getSubjectSummary);
router.get("/student/:studentId", getStudentAttendance);

module.exports = router;
