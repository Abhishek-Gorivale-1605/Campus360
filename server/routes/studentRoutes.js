const express = require("express");
const {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} = require("../controllers/studentController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, authorize("admin", "faculty"), getAllStudents);
router.get(
  "/:id",
  protect,
  authorize("admin", "faculty", "student"),
  getStudentById
);
router.post("/", protect, authorize("admin"), createStudent);
router.put("/:id", protect, authorize("admin"), updateStudent);
router.delete("/:id", protect, authorize("admin"), deleteStudent);

module.exports = router;
