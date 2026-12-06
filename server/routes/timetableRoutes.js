const express = require("express");
const {
  getTimetable,
  createTimetableEntry,
  updateTimetableEntry,
  deleteTimetableEntry,
} = require("../controllers/timetableController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, getTimetable);
router.post("/", protect, authorize("admin"), createTimetableEntry);
router.put("/:id", protect, authorize("admin"), updateTimetableEntry);
router.delete("/:id", protect, authorize("admin"), deleteTimetableEntry);

module.exports = router;
