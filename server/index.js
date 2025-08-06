const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const passport = require("passport");
const cors = require("cors");
const http = require("http");
const socketio = require("socket.io");
const path = require("path");
require("dotenv").config();
require("./passport");

const PORT = process.env.PORT || 5000;
const app = express();
const server = http.createServer(app);
const io = socketio(server, { cors: { origin: "http://localhost:3000", credentials: true } });

// Store userId <-> socketId mapping
const userSockets = {};

io.on("connection", socket => {
  // Track user-to-socket mapping
  socket.on("register", userId => {
    userSockets[userId] = socket.id;
    console.log(`User ${userId} registered with socket ${socket.id}`);
  });

  // Join room (used for both private & group chat)
  socket.on("joinRoom", roomId => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
  });

  // Handle and broadcast new message
  socket.on("send_message", message => {
    io.to(message.roomId).emit("new_message", message);
    console.log("Broadcasting message to room:", message.roomId);
  });

  socket.on("disconnect", () => {
    for (const [userId, sockId] of Object.entries(userSockets)) {
      if (sockId === socket.id) delete userSockets[userId];
    }
    console.log(`Socket ${socket.id} disconnected`);
  });
});


// Middleware
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.static('public'));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Require routes AFTER io and userSockets are defined
const habitRoutes = require("./routes/habits")(io, userSockets);
const userRoutes = require("./routes/users");
const groupRoutes = require("./routes/group");
const postRoutes = require("./routes/post");
const chatRoutes = require("./routes/chat")(io, userSockets);

// Mount API routes
app.use("/api/habits", habitRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/groups/:groupId/posts", postRoutes);
app.use("/api/group", groupRoutes);
app.use("/uploads", express.static("uploads"));

// Auth routes
app.get("/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);
app.get("/auth/google/callback",
  passport.authenticate("google", {
    successRedirect: "/auth/success",
    failureRedirect: "/auth/failure"
  })
);
app.get("/auth/success", (req, res) => {
  res.redirect("http://localhost:3000/dashboard");
});
app.get("/auth/logout", (req, res) => {
  req.logout(err => {
    if (err) return res.status(500).json({ error: "Logout failed" });
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.redirect("http://localhost:3000/");
    });
  });
});
app.get("/auth/failure", (req, res) => {
  res.send("Google login failed");
});
app.get("/auth/current-user", (req, res) => {
  if (req.isAuthenticated()) {
    res.json({ user: req.user });
  } else {
    res.status(401).json({ user: null });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Connect to MongoDB and start server
mongoose.connect(process.env.MONGO_URI, {
  autoIndex: true,
})
  .then(() => {
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => console.error(err));

app.set("io", io);
app.set("userSockets", userSockets);

module.exports.io = io;
module.exports.userSockets = userSockets;