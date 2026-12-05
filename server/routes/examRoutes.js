const express = require("express");
const {
  getAllExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
} = require("../controllers/examController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, getAllExams);
router.get("/:id", protect, getExamById);
router.post("/", protect, authorize("admin"), createExam);
router.put("/:id", protect, authorize("admin"), updateExam);
router.delete("/:id", protect, authorize("admin"), deleteExam);

module.exports = router;
