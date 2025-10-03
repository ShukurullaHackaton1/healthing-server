const express = require("express");
const router = express.Router();
const {
  register,
  login,
  getProfile,
  updateProfile,
  addFamilyMember,
  updateGamification,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const {
  registerValidation,
  loginValidation,
  validate,
} = require("../utils/validators");

router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.post("/family", protect, addFamilyMember);
router.put("/gamification", protect, updateGamification);

module.exports = router;
