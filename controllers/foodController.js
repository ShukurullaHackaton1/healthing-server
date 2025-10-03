const FoodLog = require("../models/FoodLog");
const DiabetesDiary = require("../models/DiabetesDiary");
const clarifaiService = require("../services/clarifaiService");
const fs = require("fs");

exports.uploadFood = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file uploaded" });
    }

    const { mealType, diaryId } = req.body;

    const foodLog = await FoodLog.create({
      userId: req.user._id,
      diaryId,
      imageUrl: req.file.path,
      mealType,
      timestamp: new Date(),
    });

    try {
      const analysis = await clarifaiService.analyzeFoodImage(req.file.path);

      foodLog.analysis = analysis;
      foodLog.processed = true;
      await foodLog.save();

      if (diaryId) {
        const diary = await DiabetesDiary.findById(diaryId);
        if (diary) {
          diary.meals.push({
            time: new Date().toLocaleTimeString("uz-UZ"),
            mealType,
            imageUrl: req.file.path,
            sugarEstimate: analysis.sugarEstimate,
          });
          await diary.save();
        }
      }

      res.status(201).json(foodLog);
    } catch (analysisError) {
      foodLog.processingError = analysisError.message;
      foodLog.processed = false;
      await foodLog.save();

      res.status(201).json({
        ...foodLog.toObject(),
        warning: "Image uploaded but analysis failed",
      });
    }
  } catch (error) {
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: error.message });
  }
};

exports.getFoodLogs = async (req, res) => {
  try {
    const { startDate, endDate, mealType } = req.query;

    const query = { userId: req.user._id };

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    if (mealType) {
      query.mealType = mealType;
    }

    const foodLogs = await FoodLog.find(query).sort({ timestamp: -1 });

    res.json(foodLogs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getFoodLogById = async (req, res) => {
  try {
    const foodLog = await FoodLog.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!foodLog) {
      return res.status(404).json({ message: "Food log not found" });
    }

    res.json(foodLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateFoodLog = async (req, res) => {
  try {
    const foodLog = await FoodLog.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!foodLog) {
      return res.status(404).json({ message: "Food log not found" });
    }

    if (req.body.userFeedback) {
      foodLog.userFeedback = req.body.userFeedback;
    }

    await foodLog.save();

    res.json(foodLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteFoodLog = async (req, res) => {
  try {
    const foodLog = await FoodLog.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!foodLog) {
      return res.status(404).json({ message: "Food log not found" });
    }

    if (foodLog.imageUrl && fs.existsSync(foodLog.imageUrl)) {
      fs.unlinkSync(foodLog.imageUrl);
    }

    await foodLog.deleteOne();

    res.json({ message: "Food log deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
