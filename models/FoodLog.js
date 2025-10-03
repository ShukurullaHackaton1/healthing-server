const mongoose = require("mongoose");

const foodLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    diaryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DiabetesDiary",
    },
    imageUrl: {
      type: String,
      required: true,
    },
    mealType: {
      type: String,
      enum: ["breakfast", "lunch", "dinner", "snack"],
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    analysis: {
      foods: [
        {
          name: String,
          confidence: Number,
        },
      ],
      sugarEstimate: {
        value: Number,
        unit: String,
        confidence: Number,
      },
      nutritionEstimate: {
        calories: Number,
        carbohydrates: Number,
        protein: Number,
        fat: Number,
        fiber: Number,
      },
      healthScore: Number,
      warnings: [String],
      suggestions: [String],
    },
    userFeedback: {
      isAccurate: Boolean,
      corrections: String,
    },
    processed: {
      type: Boolean,
      default: false,
    },
    processingError: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

foodLogSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model("FoodLog", foodLogSchema);
