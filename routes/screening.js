const express = require("express");
const router = express.Router();
const {
  createScreening,
  getScreenings,
  getScreeningById,
  getScreeningsByType,
} = require("../controllers/screeningController");
const { protect } = require("../middleware/auth");
const { screeningValidation, validate } = require("../utils/validators");

router.post("/", protect, screeningValidation, validate, createScreening);
router.get("/", protect, getScreenings);
router.get("/:id", protect, getScreeningById);
router.get("/type/:type", protect, getScreeningsByType);

module.exports = router;
