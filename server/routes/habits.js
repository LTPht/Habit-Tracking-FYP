const express = require("express");
const router = express.Router();
const Habit = require("../models/Habit");
const { isAuthenticated } = require("../middleware/auth");

module.exports = (io, userSockets) => {
  const router = require("express").Router();

  // GET all habits for current user
  router.get("/habits", isAuthenticated, async (req, res) => {
    const habits = await Habit.find({ userId: req.user._id });
    res.json({ habits });
  });

  // POST a new habit
  router.post("/", isAuthenticated, async (req, res) => {
    const { name } = req.body;
    const newHabit = new Habit({
      userId: req.user._id,
      name,
    });
    await newHabit.save();
    res.status(201).json(newHabit);
  });

  // GET /api/habits/incomplete-today
  router.get("/incomplete-today", isAuthenticated, async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0];

      const habits = await Habit.find({ userId: req.user._id });

      const incomplete = habits.filter((habit) => {
        return !habit.completedDates.some((date) => {
          const d = new Date(date).toISOString().split("T")[0];
          return d === today;
        });
      });

      res.json({ count: incomplete.length, habits: incomplete });
    } catch (err) {
      console.error("Error fetching incomplete habits:", err);
      res.status(500).json({ error: "Server error" });
    }
  });

  // PATCH /api/habits/:id/complete
  router.patch("/:id/complete", isAuthenticated, async (req, res) => {
    try {
      const habitId = req.params.id;
      const today = new Date().toISOString().split("T")[0]; // just the date

      const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
      if (!habit) return res.status(404).json({ error: "Habit not found" });

      const alreadyCompleted = habit.completedDates
        .map((date) => new Date(date).toISOString().split("T")[0])
        .includes(today);

      if (!alreadyCompleted) {
        habit.completedDates.push(new Date(today));
        await habit.save();
      }
      habit.completedDates.sort((a, b) => new Date(a) - new Date(b));
      res.json(habit);

      // After marking a habit as complete
      if (userSockets[req.user._id]) {
        // Calculate new incomplete count
        const today = new Date().toISOString().split("T")[0];
        const habits = await Habit.find({ userId: req.user._id });
        const incomplete = habits.filter((habit) => {
          return !habit.completedDates.some((date) => {
            const d = new Date(date).toISOString().split("T")[0];
            return d === today;
          });
        });
        io.to(userSockets[req.user._id]).emit("habitNotification", {
          count: incomplete.length,
        });
      }
    } catch (err) {
      console.error("Error completing habit:", err);
      res.status(500).json({ error: "Server error" });
    }
  });

  router.delete("/:id", isAuthenticated, async (req, res) => {
    try {
      const result = await Habit.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id,
      });
      if (!result) return res.status(404).json({ error: "Habit not found" });
      res.json({ success: true });
    } catch (err) {
      console.error("Error deleting habit:", err);
      res.status(500).json({ error: "Server error" });
    }
  });

  // Add this above module.exports
  router.get("/notifications", isAuthenticated, async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const habits = await Habit.find({ userId: req.user._id });
      const incomplete = habits.filter((habit) => {
        return !habit.completedDates.some((date) => {
          const d = new Date(date).toISOString().split("T")[0];
          return d === today;
        });
      });
      res.json({ count: incomplete.length, habits: incomplete });
    } catch (err) {
      console.error("Error fetching notifications:", err);
      res.status(500).json({ error: "Server error" });
    }
  });
  return router;
};