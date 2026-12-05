const express = require("express");
const {
  saveMarks,
  getMarks,
  getStudentMarks,
} = require("../controllers/marksController");

const router = express.Router();

router.post("/", saveMarks);
router.get("/", getMarks);
router.get("/student/:studentId", getStudentMarks);

module.exports = router;
