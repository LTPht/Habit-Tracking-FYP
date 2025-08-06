const express = require("express");
const {isAuthenticated} = require("../middleware/auth");
const User = require("../models/User");
const Habit = require("../models/Habit");
const createUser = require("../utils/createUser");
const passport = require("passport");
const path = require("path");
const multer = require("multer");
const router = express.Router();
const bcrypt = require("bcrypt");


// POST /api/users/signup
router.post("/signup", async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: "All fields are required." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: "User already exists with that email." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
      provider: "local", // optional field for flexibility (e.g., Google vs manual)
    });

    res.status(201).json({ message: "User created", user: newUser });
    
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Server error." });
  }
});

// POST /api/users/login — log in a user
router.post("/login", async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) return res.status(400).json({ error: "User not found" });

    if (user.googleId) {
      return res.status(401).json({
        error: "This account uses Google sign-in. Please log in via Google.",
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    // Log in manually using Passport
    req.login(user, (err) => {
      if (err) return next(err);
      return res.status(200).json({ message: "Logged in successfully", user });
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

//Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../public/uploads"));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  // Accept image mimetypes only
  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed (jpg, png, gif, webp)"), false);
  }
};

const upload = multer({ storage, fileFilter });

router.patch("/profile-picture", isAuthenticated, (req, res) => {
  upload.single("profilePicture")(req, res, async (err) => {
    if (err) {
      console.error("Upload error:", err.message);
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    try {
      const imageUrl = `http://localhost:5000/uploads/${req.file.filename}`;
      const user = await User.findByIdAndUpdate(
        req.user._id,
        { profilePicture: imageUrl },
        { new: true }
      );
      res.json({ message: "Profile picture updated", profilePicture: user.profilePicture });
    } catch (updateErr) {
      console.error("Database error:", updateErr);
      res.status(500).json({ error: "Failed to update user profile" });
    }
  });
});

// GET /api/users/profile – returns current logged-in user
router.get("/profile", isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("username email googleId createdAt profilePicture following")
      .populate("following", "_id"); // You could populate more if needed

    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      googleId: user.googleId,
      createdAt: user.createdAt,
      profilePicture: user.profilePicture,
      following: user.following.map(f => f._id.toString()), // string array for easy checking
    });
  } catch (err) {
    console.error("Error fetching user profile:", err);
    res.status(500).json({ error: "Failed to load profile" });
  }
});

// PUT /api/users/profile
router.put("/profile", isAuthenticated, async (req, res) => {
  const { username, bio } = req.body;

  try {
    const update = {};
    if (username !== undefined) update.username = username;
    if (bio !== undefined) update.bio = bio;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      update,
      { new: true }
    ).select("-password");

    res.json(user);
  } catch (err) {
    console.error("Failed to update profile:", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// POST /api/users/change-password
router.post("/change-password", isAuthenticated, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id);

  if (!user || user.googleId) {
    return res.status(403).json({ error: "Password change not allowed" });
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) return res.status(401).json({ error: "Incorrect current password" });

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({ message: "Password changed successfully" });
});

// GET /api/users/suggestions
router.get("/suggestions", isAuthenticated, async (req, res) => {
  try {
    const allUsers = await User.find({ _id: { $ne: req.user._id } })
      .select("username email profilePicture bio createdAt");

    const followingIds = req.user.following || [];
    const suggestions = allUsers.filter(u => !followingIds.includes(u._id));

    res.json(suggestions); // <-- make sure this is an array
  } catch (err) {
    console.error("Error getting suggestions:", err);
    res.status(500).json({ error: "Failed to load suggestions" });
  }
});

// GET /api/users/following-habits
router.get("/following-habits", isAuthenticated, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id).populate(
      "following",
      "username displayName email profilePicture"
    );

    const today = new Date().toISOString().split("T")[0];

    const habitsByUser = await Promise.all(
      currentUser.following.map(async (user) => {
        const habits = await Habit.find({ userId: user._id });

        const completed = [];
        const pending = [];

        for (const habit of habits) {
          const isCompleteToday = habit.completedDates.some((date) => {
            const d = new Date(date).toISOString().split("T")[0];
            return d === today;
          });

          const habitSummary = {
            id: habit._id,
            name: habit.name,
          };

          if (isCompleteToday) {
            completed.push(habitSummary);
          } else {
            pending.push(habitSummary);
          }
        }

        return {
          user: {
            id: user._id,
            name: user.displayName || user.username || user.email,
            profilePicture: user.profilePicture || null,
          },
          habits: {
            completed,
            pending,
          },
        };
      })
    );

    res.json(habitsByUser);
  } catch (err) {
    console.error("Following habits error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get all users the logged-in user is following
router.get("/following", isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("following", "username email profilePicture bio createdAt");
    res.json(user.following);
  } catch (err) {
    console.error("Error fetching following:", err);
    res.status(500).json({ error: "Failed to fetch following users" });
  }
});

// Get all users following the logged-in user
router.get("/followers", isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("followers", "username email profilePicture bio createdAt");
    res.json(user.followers);
  } catch (err) {
    console.error("Error fetching followers:", err);
    res.status(500).json({ error: "Failed to fetch followers" });
  }
});

//GET /api/users/following-activity
router.get("/following-activity", isAuthenticated, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id).populate("following");
    const following = currentUser.following || [];

    const normalizeToLocal = (date) => {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      return d;
    };

    const calculateStreak = (dates = []) => {
      const today = normalizeToLocal(new Date());
      const sorted = [...dates]
        .map(d => normalizeToLocal(d))
        .sort((a, b) => b - a);

      let streak = 0;
      for (let i = 0; i < sorted.length; i++) {
        const diff = Math.floor((today - sorted[i]) / (1000 * 60 * 60 * 24));
        if (diff === streak) {
          streak++;
        } else {
          break;
        }
      }

      return streak;
    };

    const today = normalizeToLocal(new Date());

    const activities = await Promise.all(
      following.map(async (followedUser) => {
        const habits = await Habit.find({ userId: followedUser._id });

        // Calculate streak for each habit
        const enrichedHabits = habits.map((habit) => ({
          ...habit.toObject(),
          streak: calculateStreak(habit.completedDates),
        }));

        const formattedHabits = enrichedHabits.map((habit) => ({
          id: habit._id,
          name: habit.name,
          streak: habit.streak,
          completedToday: (habit.completedDates || []).some(
            (date) => normalizeToLocal(date).getTime() === today.getTime()
          ),
        }));

        const countToday = formattedHabits.filter((h) => h.completedToday).length;

        return {
          friend: {
            id: followedUser._id,
            username: followedUser.username,
            email: followedUser.email,
          },
          habits: formattedHabits,
          count: countToday,
        };
      })
    );

    res.json(activities);
  } catch (err) {
    console.error("Error fetching following activity:", err);
    res.status(500).json({ error: "Failed to load activity feed" });
  }
});

// GET /api/users/search?query=...
router.get("/search", async (req, res) => {
  const { query } = req.query;
  if (!query) return res.status(400).json({ error: "Query is required" });

  const normalize = (str) =>
    str
      .toLowerCase()
      .replace(/[^a-z0-9]/gi, "") // remove symbols
      .split(" ")
      .sort()
      .join(" "); // for word reordering

  const allUsers = await User.find({}, "username email profilePicture");

  const filtered = allUsers.filter((user) => {
    const normalizedUsername = normalize(user.username);
    const normalizedQuery = normalize(query);
    return normalizedUsername.includes(normalizedQuery);
  });

  res.json(filtered);
});

// GET /api/users/:id — Public profile lookup
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      "username email bio createdAt profilePicture"
    );

    if (!user) return res.status(404).json({ error: "User not found" });

    res.json(user);
  } catch (err) {
    console.error("Error fetching user:", err);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

// POST /users/:id/unfollow
router.post("/:id/unfollow", isAuthenticated, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }

    currentUser.following = currentUser.following.filter(
      id => id.toString() !== targetUser._id.toString()
    );
    targetUser.followers = targetUser.followers.filter(
      id => id.toString() !== currentUser._id.toString()
    );

    await currentUser.save();
    await targetUser.save();

    res.json({ success: true, message: `Unfollowed ${targetUser.username}` });
  } catch (err) {
    console.error("Unfollow error:", err);
    res.status(500).json({ error: "Server error during unfollow" });
  }
});

// POST /api/users/:id/follow
router.post("/:id/follow", isAuthenticated, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    const targetUser = await User.findById(req.params.id);

    if (!targetUser || currentUser._id.equals(targetUser._id)) {
      return res.status(400).json({ error: "Invalid follow request" });
    }

    if (!currentUser.following.includes(targetUser._id)) {
      currentUser.following.push(targetUser._id);
      targetUser.followers.push(currentUser._id);

      await currentUser.save();
      await targetUser.save();
    }

    res.json({ success: true, message: `Followed ${targetUser.username}` });
  } catch (err) {
    console.error("Follow error:", err);
    res.status(500).json({ error: "Server error during follow" });
  }
});

module.exports = router;