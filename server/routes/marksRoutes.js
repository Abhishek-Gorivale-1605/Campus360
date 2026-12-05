const express = require("express");
const {
  saveMarks,
  getMarks,
  getStudentMarks,
} = require("../controllers/marksController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, authorize("admin", "faculty"), saveMarks);
router.get("/", protect, authorize("admin", "faculty"), getMarks);
router.get(
  "/student/:studentId",
  protect,
  authorize("admin", "faculty", "student"),
  getStudentMarks
);

module.exports = router;
