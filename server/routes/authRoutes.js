const express = require("express");
const {
  registerStudent,
  login,
  getMe,
  getAllUsers,
  createUser,
  deleteUser,
  getPendingRequests,
  approveRequest,
  rejectRequest,
} = require("../controllers/authController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/register", registerStudent);
router.post("/login", login);
router.get("/me", protect, getMe);
router.get("/users", protect, authorize("admin"), getAllUsers);
router.post("/users", protect, authorize("admin"), createUser);
router.delete("/users/:id", protect, authorize("admin"), deleteUser);
router.get("/requests", protect, authorize("admin"), getPendingRequests);
router.put(
  "/requests/:id/approve",
  protect,
  authorize("admin"),
  approveRequest
);
router.put("/requests/:id/reject", protect, authorize("admin"), rejectRequest);

module.exports = router;
