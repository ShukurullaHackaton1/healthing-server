const express = require("express");
const router = express.Router();
const {
  createReminder,
  getReminders,
  getReminderById,
  updateReminder,
  deleteReminder,
  completeReminder,
  snoozeReminder,
} = require("../controllers/reminderController");
const { protect } = require("../middleware/auth");

router.post("/", protect, createReminder);
router.get("/", protect, getReminders);
router.get("/:id", protect, getReminderById);
router.put("/:id", protect, updateReminder);
router.delete("/:id", protect, deleteReminder);
router.post("/:id/complete", protect, completeReminder);
router.post("/:id/snooze", protect, snoozeReminder);

module.exports = router;
