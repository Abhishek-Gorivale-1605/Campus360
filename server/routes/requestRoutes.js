const express = require("express");
const {
  getRequests,
  createRequest,
  updateRequest,
  deleteRequest,
  decideRequest,
} = require("../controllers/requestController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, getRequests);
router.post("/", protect, authorize("student"), createRequest);
router.put(
  "/:id/decide",
  protect,
  authorize("admin", "faculty"),
  decideRequest
);
router.put("/:id", protect, authorize("student"), updateRequest);
router.delete("/:id", protect, authorize("student"), deleteRequest);

module.exports = router;
