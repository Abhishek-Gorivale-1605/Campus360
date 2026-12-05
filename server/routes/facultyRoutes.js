const express = require("express");
const {
  getAllFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
} = require("../controllers/facultyController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, authorize("admin"), getAllFaculty);
router.get("/:id", protect, authorize("admin"), getFacultyById);
router.post("/", protect, authorize("admin"), createFaculty);
router.put("/:id", protect, authorize("admin"), updateFaculty);
router.delete("/:id", protect, authorize("admin"), deleteFaculty);

module.exports = router;
