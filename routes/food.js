const express = require("express");
const router = express.Router();
const {
  uploadFood,
  getFoodLogs,
  getFoodLogById,
  updateFoodLog,
  deleteFoodLog,
} = require("../controllers/foodController");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.post("/upload", protect, upload.single("foodImage"), uploadFood);
router.get("/", protect, getFoodLogs);
router.get("/:id", protect, getFoodLogById);
router.put("/:id", protect, updateFoodLog);
router.delete("/:id", protect, deleteFoodLog);

module.exports = router;
