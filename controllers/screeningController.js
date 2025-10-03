const Screening = require("../models/Screening");
const User = require("../models/User");

exports.createScreening = async (req, res) => {
  try {
    const { type, answers } = req.body;

    const riskAssessment = calculateRiskScore(type, answers, req.user);

    const screening = await Screening.create({
      userId: req.user._id,
      type,
      answers,
      riskLevel: riskAssessment.riskLevel,
      riskScore: riskAssessment.riskScore,
      recommendations: riskAssessment.recommendations,
      nextScreeningDate: riskAssessment.nextScreeningDate,
    });

    const user = await User.findById(req.user._id);
    user.gamification.points += 20;
    if (!user.gamification.badges.includes("health_conscious")) {
      user.gamification.badges.push("health_conscious");
    }
    await user.save();

    res.status(201).json(screening);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getScreenings = async (req, res) => {
  try {
    const screenings = await Screening.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    res.json(screenings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getScreeningById = async (req, res) => {
  try {
    const screening = await Screening.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!screening) {
      return res.status(404).json({ message: "Screening not found" });
    }

    res.json(screening);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getScreeningsByType = async (req, res) => {
  try {
    const screenings = await Screening.find({
      userId: req.user._id,
      type: req.params.type,
    }).sort({ createdAt: -1 });

    res.json(screenings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

function calculateRiskScore(type, answers, user) {
  let riskScore = 0;
  let riskLevel = "low";
  let recommendations = [];
  let nextScreeningDate = new Date();

  const age = user.getAge();

  switch (type) {
    case "cardiovascular":
      if (age > 50) riskScore += 20;
      if (age > 60) riskScore += 10;
      if (answers.get("smoking") === "yes") riskScore += 25;
      if (answers.get("highBloodPressure") === "yes") riskScore += 20;
      if (answers.get("diabetes") === "yes") riskScore += 15;
      if (answers.get("familyHistory") === "yes") riskScore += 15;
      if (answers.get("physicalActivity") === "sedentary") riskScore += 10;

      if (riskScore >= 60) {
        riskLevel = "high";
        recommendations.push("Zudlik bilan kardiologga murojaat qiling");
        recommendations.push("Qon bosimini muntazam tekshiring");
        nextScreeningDate.setMonth(nextScreeningDate.getMonth() + 3);
      } else if (riskScore >= 30) {
        riskLevel = "medium";
        recommendations.push("Sog'lom turmush tarziga rioya qiling");
        recommendations.push("6 oydan keyin qayta tekshiring");
        nextScreeningDate.setMonth(nextScreeningDate.getMonth() + 6);
      } else {
        recommendations.push("Sog'lom turmush tarzini davom ettiring");
        nextScreeningDate.setFullYear(nextScreeningDate.getFullYear() + 1);
      }
      break;

    case "diabetes":
      if (age > 45) riskScore += 15;
      if (answers.get("familyHistory") === "yes") riskScore += 25;
      if (answers.get("overweight") === "yes") riskScore += 20;
      if (answers.get("physicalActivity") === "sedentary") riskScore += 15;
      if (answers.get("highBloodPressure") === "yes") riskScore += 10;

      if (riskScore >= 50) {
        riskLevel = "high";
        recommendations.push("Qon shakarini tekshiring");
        recommendations.push("Endokrinologga murojaat qiling");
        nextScreeningDate.setMonth(nextScreeningDate.getMonth() + 3);
      } else if (riskScore >= 25) {
        riskLevel = "medium";
        recommendations.push("Vazningizni nazorat qiling");
        recommendations.push("6 oydan keyin qayta tekshiring");
        nextScreeningDate.setMonth(nextScreeningDate.getMonth() + 6);
      } else {
        recommendations.push("Sog'lom ovqatlanishni davom ettiring");
        nextScreeningDate.setFullYear(nextScreeningDate.getFullYear() + 1);
      }
      break;

    case "cervical_cancer":
      if (age >= 35 && age <= 55) {
        recommendations.push("Yiliga 1 marta skrining o'tkazing");
        nextScreeningDate.setFullYear(nextScreeningDate.getFullYear() + 1);
      }
      if (answers.get("symptoms") === "yes") {
        riskLevel = "high";
        riskScore = 70;
        recommendations.push("Zudlik bilan ginekologga murojaat qiling");
        nextScreeningDate.setMonth(nextScreeningDate.getMonth() + 1);
      }
      break;

    case "breast_cancer":
      if (age >= 45 && age <= 65) {
        recommendations.push("2 yilda 1 marta mammografiya o'tkazing");
        nextScreeningDate.setFullYear(nextScreeningDate.getFullYear() + 2);
      }
      if (answers.get("familyHistory") === "yes") {
        riskScore += 30;
        riskLevel = "medium";
      }
      if (answers.get("symptoms") === "yes") {
        riskLevel = "high";
        riskScore = 80;
        recommendations.push("Zudlik bilan mammologga murojaat qiling");
        nextScreeningDate.setMonth(nextScreeningDate.getMonth() + 1);
      }
      break;

    case "tuberculosis":
      if (answers.get("chronicDisease") === "yes") riskScore += 30;
      if (answers.get("symptoms") === "yes") riskScore += 40;
      if (answers.get("contact") === "yes") riskScore += 20;

      if (riskScore >= 50) {
        riskLevel = "high";
        recommendations.push("Zudlik bilan ftiziatrga murojaat qiling");
        recommendations.push("Fluorografiya o'tkazing");
        nextScreeningDate.setMonth(nextScreeningDate.getMonth() + 1);
      } else {
        recommendations.push("Yiliga 1 marta fluorografiya o'tkazing");
        nextScreeningDate.setFullYear(nextScreeningDate.getFullYear() + 1);
      }
      break;
  }

  return {
    riskScore,
    riskLevel,
    recommendations,
    nextScreeningDate,
  };
}
