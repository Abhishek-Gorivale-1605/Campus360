const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// Helper to create notifications safely without crashing the triggering request
async function createNotifications(userIds, { type, message, link = "/" }) {
  try {
    const uniqueIds = Array.from(
      new Set((userIds || []).filter(Boolean).map((id) => String(id)))
    );
    if (uniqueIds.length === 0) return;

    const docs = uniqueIds.map((userId) => ({
      user: userId,
      type,
      message,
      link,
      read: false,
    }));
    await Notification.insertMany(docs);
  } catch (err) {
    console.error("Failed to create notifications:", err.message);
  }
}

// GET /api/notifications - Only the signed-in user's notifications, newest first
const getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(40);
    return res.status(200).json(notifications);
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/notifications/read-all - Mark all of the current user's notifications read
const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, read: false },
      { $set: { read: true } }
    );
    return res.status(200).json({ message: "All notifications marked as read" });
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/notifications/:id/read - Mark one notification read (owner only)
const markOneRead = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid notification ID" });
    }

    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    if (String(notification.user) !== String(req.user._id)) {
      return res.status(403).json({
        message: "Forbidden: you can only update your own notifications",
      });
    }

    notification.read = true;
    await notification.save();
    return res.status(200).json(notification);
  } catch {
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  createNotifications,
  getMyNotifications,
  markAllRead,
  markOneRead,
};
