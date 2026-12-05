const express = require("express");
const {
  registerStudent,
  login,
  getMe,
  getAllUsers,
  createUser,
  deleteUser,
} = require("../controllers/authController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/register", registerStudent);
router.post("/login", login);
router.get("/me", protect, getMe);
router.get("/users", protect, authorize("admin"), getAllUsers);
router.post("/users", protect, authorize("admin"), createUser);
router.delete("/users/:id", protect, authorize("admin"), deleteUser);

module.exports = router;
