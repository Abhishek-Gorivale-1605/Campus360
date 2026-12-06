const express = require("express");
const {
  registerStudent,
  login,
  getMe,
  updateMe,
  changePassword,
  getAllUsers,
  createUser,
  deleteUser,
} = require("../controllers/authController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/register", registerStudent);
router.post("/login", login);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);
router.put("/change-password", protect, changePassword);
router.get("/users", protect, authorize("admin"), getAllUsers);
router.post("/users", protect, authorize("admin"), createUser);
router.delete("/users/:id", protect, authorize("admin"), deleteUser);

module.exports = router;
