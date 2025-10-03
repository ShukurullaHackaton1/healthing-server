const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const cron = require("node-cron");

dotenv.config();

const authRoutes = require("./routes/auth");
const screeningRoutes = require("./routes/screening");
const diabetesRoutes = require("./routes/diabetes");
const reminderRoutes = require("./routes/reminder");
const foodRoutes = require("./routes/food");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

app.use("/api/auth", authRoutes);
app.use("/api/screening", screeningRoutes);
app.use("/api/diabetes", diabetesRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/food", foodRoutes);

cron.schedule("0 8 * * *", () => {
  console.log("Running daily reminder check");
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Server error", error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
