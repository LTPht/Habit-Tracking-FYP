const mongoose = require("mongoose");

const habitSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  completedDates: [{ type: Date }], // for tracking daily check-ins
});

module.exports = mongoose.model("Habit", habitSchema);