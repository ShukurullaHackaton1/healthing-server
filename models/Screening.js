const mongoose = require("mongoose");

const screeningSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "cardiovascular",
        "diabetes",
        "cervical_cancer",
        "breast_cancer",
        "tuberculosis",
      ],
      required: true,
    },
    answers: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      required: true,
    },
    riskLevel: {
      type: String,
      enum: ["low", "medium", "high"],
      required: true,
    },
    riskScore: {
      type: Number,
      required: true,
    },
    recommendations: [
      {
        type: String,
      },
    ],
    nextScreeningDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["completed", "pending", "cancelled"],
      default: "completed",
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

screeningSchema.index({ userId: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model("Screening", screeningSchema);
