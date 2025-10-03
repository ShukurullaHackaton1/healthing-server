const User = require("../models/User");
const jwt = require("jsonwebtoken");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

exports.register = async (req, res) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      dateOfBirth,
      gender,
      phone,
      hasDiabetes,
      chronicDiseases,
    } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({
      email,
      password,
      firstName,
      lastName,
      dateOfBirth,
      gender,
      phone,
      hasDiabetes,
      chronicDiseases,
    });

    res.status(201).json({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    user.gamification.lastCheckIn = new Date();
    user.gamification.streak += 1;
    user.gamification.points += 10;
    await user.save();

    res.json({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      hasDiabetes: user.hasDiabetes,
      preferences: user.preferences,
      gamification: user.gamification,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.firstName = req.body.firstName || user.firstName;
      user.lastName = req.body.lastName || user.lastName;
      user.phone = req.body.phone || user.phone;
      user.hasDiabetes =
        req.body.hasDiabetes !== undefined
          ? req.body.hasDiabetes
          : user.hasDiabetes;
      user.chronicDiseases = req.body.chronicDiseases || user.chronicDiseases;
      user.preferences = { ...user.preferences, ...req.body.preferences };

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        hasDiabetes: updatedUser.hasDiabetes,
        preferences: updatedUser.preferences,
        token: generateToken(updatedUser._id),
      });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addFamilyMember = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    user.familyMembers.push(req.body);
    await user.save();

    res.status(201).json(user.familyMembers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateGamification = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    const { points, badge } = req.body;

    if (points) {
      user.gamification.points += points;
      user.gamification.level = Math.floor(user.gamification.points / 100) + 1;
    }

    if (badge && !user.gamification.badges.includes(badge)) {
      user.gamification.badges.push(badge);
    }

    await user.save();

    res.json(user.gamification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
