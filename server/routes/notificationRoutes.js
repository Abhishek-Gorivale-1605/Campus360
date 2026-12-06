const express = require("express");
const {
  getMyNotifications,
  markAllRead,
  markOneRead,
} = require("../controllers/notificationController");
const { protect } = require("../middleware/auth");

const router = express.Router();

// Register /read-all before /:id/read so Express matches the static path first
router.get("/", protect, getMyNotifications);
router.put("/read-all", protect, markAllRead);
router.put("/:id/read", protect, markOneRead);

module.exports = router;
