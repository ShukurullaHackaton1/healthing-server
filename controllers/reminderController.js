const Reminder = require("../models/Reminder");

exports.createReminder = async (req, res) => {
  try {
    const reminder = await Reminder.create({
      userId: req.user._id,
      ...req.body,
    });

    res.status(201).json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getReminders = async (req, res) => {
  try {
    const { isActive, type } = req.query;

    const query = { userId: req.user._id };

    if (isActive !== undefined) {
      query.isActive = isActive === "true";
    }

    if (type) {
      query.type = type;
    }

    const reminders = await Reminder.find(query).sort({ scheduledTime: 1 });

    res.json(reminders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getReminderById = async (req, res) => {
  try {
    const reminder = await Reminder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    res.json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    Object.assign(reminder, req.body);
    await reminder.save();

    res.json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    await reminder.deleteOne();

    res.json({ message: "Reminder deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.completeReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    reminder.isCompleted = true;
    reminder.completedAt = new Date();

    if (reminder.frequency !== "once") {
      const newReminder = new Reminder({
        userId: reminder.userId,
        type: reminder.type,
        title: reminder.title,
        description: reminder.description,
        scheduledTime: calculateNextScheduledTime(
          reminder.scheduledTime,
          reminder.frequency
        ),
        frequency: reminder.frequency,
        daysOfWeek: reminder.daysOfWeek,
        isActive: reminder.isActive,
        metadata: reminder.metadata,
      });
      await newReminder.save();
    }

    await reminder.save();

    res.json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.snoozeReminder = async (req, res) => {
  try {
    const { minutes = 15 } = req.body;

    const reminder = await Reminder.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    const snoozeTime = new Date();
    snoozeTime.setMinutes(snoozeTime.getMinutes() + minutes);

    reminder.snoozeUntil = snoozeTime;
    await reminder.save();

    res.json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

function calculateNextScheduledTime(currentTime, frequency) {
  const nextTime = new Date(currentTime);

  switch (frequency) {
    case "daily":
      nextTime.setDate(nextTime.getDate() + 1);
      break;
    case "weekly":
      nextTime.setDate(nextTime.getDate() + 7);
      break;
    case "monthly":
      nextTime.setMonth(nextTime.getMonth() + 1);
      break;
    case "yearly":
      nextTime.setFullYear(nextTime.getFullYear() + 1);
      break;
  }

  return nextTime;
}
