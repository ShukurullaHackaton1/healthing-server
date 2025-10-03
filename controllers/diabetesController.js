const DiabetesDiary = require("../models/DiabetesDiary");
const User = require("../models/User");

exports.createEntry = async (req, res) => {
  try {
    const entry = await DiabetesDiary.create({
      userId: req.user._id,
      ...req.body,
    });

    const user = await User.findById(req.user._id);
    user.gamification.points += 5;
    user.gamification.lastCheckIn = new Date();
    await user.save();

    res.status(201).json(entry);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getEntries = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const query = { userId: req.user._id };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const entries = await DiabetesDiary.find(query).sort({ date: -1 });

    res.json(entries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getEntryById = async (req, res) => {
  try {
    const entry = await DiabetesDiary.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!entry) {
      return res.status(404).json({ message: "Entry not found" });
    }

    res.json(entry);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateEntry = async (req, res) => {
  try {
    const entry = await DiabetesDiary.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!entry) {
      return res.status(404).json({ message: "Entry not found" });
    }

    Object.assign(entry, req.body);
    await entry.save();

    res.json(entry);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteEntry = async (req, res) => {
  try {
    const entry = await DiabetesDiary.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!entry) {
      return res.status(404).json({ message: "Entry not found" });
    }

    await entry.deleteOne();

    res.json({ message: "Entry deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStatistics = async (req, res) => {
  try {
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const entries = await DiabetesDiary.find({
      userId: req.user._id,
      date: { $gte: startDate },
    }).sort({ date: 1 });

    const glucoseData = [];
    const averageGlucose = [];
    const mealCount = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
    let totalGlucose = 0;
    let glucoseCount = 0;

    entries.forEach((entry) => {
      entry.glucoseReadings.forEach((reading) => {
        glucoseData.push({
          date: entry.date,
          time: reading.time,
          value: reading.value,
          mealType: reading.mealType,
        });
        totalGlucose += reading.value;
        glucoseCount++;
      });

      entry.meals.forEach((meal) => {
        mealCount[meal.mealType]++;
      });

      if (entry.glucoseReadings.length > 0) {
        const dayAvg =
          entry.glucoseReadings.reduce((sum, r) => sum + r.value, 0) /
          entry.glucoseReadings.length;
        averageGlucose.push({
          date: entry.date,
          average: dayAvg,
        });
      }
    });

    const avgGlucose = glucoseCount > 0 ? totalGlucose / glucoseCount : 0;

    const statistics = {
      totalEntries: entries.length,
      averageGlucose: Math.round(avgGlucose * 10) / 10,
      glucoseData,
      averageGlucoseByDay: averageGlucose,
      mealCount,
      timeInRange: calculateTimeInRange(glucoseData),
      trends: analyzeTrends(averageGlucose),
    };

    res.json(statistics);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

function calculateTimeInRange(glucoseData) {
  if (glucoseData.length === 0) return { low: 0, target: 0, high: 0 };

  let low = 0;
  let target = 0;
  let high = 0;

  glucoseData.forEach((reading) => {
    if (reading.value < 70) low++;
    else if (reading.value >= 70 && reading.value <= 180) target++;
    else high++;
  });

  const total = glucoseData.length;

  return {
    low: Math.round((low / total) * 100),
    target: Math.round((target / total) * 100),
    high: Math.round((high / total) * 100),
  };
}

function analyzeTrends(averageGlucose) {
  if (averageGlucose.length < 7) return "stable";

  const recent = averageGlucose.slice(-7).map((d) => d.average);
  const older = averageGlucose.slice(-14, -7).map((d) => d.average);

  if (older.length === 0) return "stable";

  const recentAvg = recent.reduce((sum, val) => sum + val, 0) / recent.length;
  const olderAvg = older.reduce((sum, val) => sum + val, 0) / older.length;

  const change = ((recentAvg - olderAvg) / olderAvg) * 100;

  if (change > 10) return "increasing";
  if (change < -10) return "decreasing";
  return "stable";
}

exports.generateReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const query = {
      userId: req.user._id,
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      },
    };

    const entries = await DiabetesDiary.find(query).sort({ date: 1 });
    const user = await User.findById(req.user._id).select("-password");

    const report = {
      patient: {
        name: `${user.firstName} ${user.lastName}`,
        age: user.getAge(),
        gender: user.gender,
      },
      period: {
        start: startDate,
        end: endDate,
      },
      summary: {
        totalDays: entries.length,
        averageGlucose: 0,
        lowestGlucose: Infinity,
        highestGlucose: -Infinity,
        timeInRange: { low: 0, target: 0, high: 0 },
      },
      dailyEntries: [],
      recommendations: [],
    };

    let totalGlucose = 0;
    let glucoseCount = 0;

    entries.forEach((entry) => {
      const dayData = {
        date: entry.date,
        glucoseReadings: entry.glucoseReadings,
        meals: entry.meals,
        medications: entry.medications,
        physicalActivity: entry.physicalActivity,
        notes: entry.notes,
      };

      entry.glucoseReadings.forEach((reading) => {
        totalGlucose += reading.value;
        glucoseCount++;

        if (reading.value < report.summary.lowestGlucose) {
          report.summary.lowestGlucose = reading.value;
        }
        if (reading.value > report.summary.highestGlucose) {
          report.summary.highestGlucose = reading.value;
        }
      });

      report.dailyEntries.push(dayData);
    });

    report.summary.averageGlucose =
      glucoseCount > 0
        ? Math.round((totalGlucose / glucoseCount) * 10) / 10
        : 0;

    if (report.summary.averageGlucose > 180) {
      report.recommendations.push(
        "O'rtacha qon shakari darajasi yuqori. Shifokor bilan maslahatlashing."
      );
    }
    if (report.summary.lowestGlucose < 70) {
      report.recommendations.push(
        "Gipoglikemiya holatlari qayd etilgan. Ehtiyot bo'ling."
      );
    }

    res.json(report);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
