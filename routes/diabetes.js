const express = require("express");
const router = express.Router();
const {
  createEntry,
  getEntries,
  getEntryById,
  updateEntry,
  deleteEntry,
  getStatistics,
  generateReport,
} = require("../controllers/diabetesController");
const { protect } = require("../middleware/auth");
const { diabetesEntryValidation, validate } = require("../utils/validators");

router.post("/", protect, diabetesEntryValidation, validate, createEntry);
router.get("/", protect, getEntries);
router.get("/statistics", protect, getStatistics);
router.get("/report", protect, generateReport);
router.get("/:id", protect, getEntryById);
router.put("/:id", protect, updateEntry);
router.delete("/:id", protect, deleteEntry);

module.exports = router;
