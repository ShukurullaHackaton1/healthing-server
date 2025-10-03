const mongoose = require("mongoose");

const diabetesDiarySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    glucoseReadings: [
      {
        time: { type: String, required: true },
        value: { type: Number, required: true },
        unit: { type: String, default: "mg/dL" },
        mealType: {
          type: String,
          enum: [
            "before_breakfast",
            "after_breakfast",
            "before_lunch",
            "after_lunch",
            "before_dinner",
            "after_dinner",
            "bedtime",
            "other",
          ],
        },
        notes: String,
      },
    ],
    meals: [
      {
        time: { type: String, required: true },
        mealType: {
          type: String,
          enum: ["breakfast", "lunch", "dinner", "snack"],
          required: true,
        },
        description: String,
        carbohydrates: Number,
        calories: Number,
        imageUrl: String,
        sugarEstimate: {
          value: Number,
          confidence: Number,
          analyzedBy: String,
        },
      },
    ],
    medications: [
      {
        name: { type: String, required: true },
        dosage: String,
        time: String,
        taken: { type: Boolean, default: false },
      },
    ],
    physicalActivity: [
      {
        type: String,
        duration: Number,
        intensity: {
          type: String,
          enum: ["light", "moderate", "vigorous"],
        },
        time: String,
      },
    ],
    symptoms: [
      {
        type: String,
        severity: {
          type: String,
          enum: ["mild", "moderate", "severe"],
        },
        time: String,
      },
    ],
    stressLevel: {
      type: Number,
      min: 1,
      max: 10,
    },
    sleepHours: {
      type: Number,
    },
    waterIntake: {
      type: Number,
    },
    weight: {
      type: Number,
    },
    bloodPressure: {
      systolic: Number,
      diastolic: Number,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

diabetesDiarySchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model("DiabetesDiary", diabetesDiarySchema);
