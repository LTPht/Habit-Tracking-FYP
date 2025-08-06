const express = require("express");
const { isAuthenticated } = require("../middleware/auth");
const ChatRequest = require("../models/ChatRequest");
const ChatRoom = require("../models/ChatRoom");
const User = require("../models/User");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/chat"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `chat-${Date.now()}${ext}`);
  },
});

const upload = multer({ storage });

module.exports = (io, userSockets) => {
  const router = express.Router();

  // POST api/chat/request
  router.post("/request", isAuthenticated, async (req, res) => {
    const { toUserId, requestMessage } = req.body;
    const fromUserId = req.user._id;

    if (fromUserId.equals(toUserId)) return res.status(400).json({ error: "Cannot message yourself." });

    // Check for existing request
    let request = await ChatRequest.findOne({ from: fromUserId, to: toUserId });
    if (request) {
      if (request.status === "declined" && request.attempts < 3) {
        request.attempts += 1;
        request.status = "pending";
        request.requestMessage = requestMessage; // update message
        await request.save();
        return res.json({ message: "Request sent again." });
      }
      if (request.status === "pending") return res.status(400).json({ error: "Request already pending." });
      if (request.status === "accepted") return res.status(400).json({ error: "Already connected." });
      if (request.attempts >= 3) return res.status(400).json({ error: "Max attempts reached for today." });
    } else {
      request = await ChatRequest.create({ from: fromUserId, to: toUserId, requestMessage });
    }
    // After creating a new chat request
    if (userSockets[toUserId]) {
      io.to(userSockets[toUserId]).emit("chatRequest", {
        from: req.user._id,
        username: req.user.username,
        requestMessage,
        _id: request._id,
      });
    }

    res.json({ message: "Chat request sent." });
  });

  // POST api/chat/accept
  router.post("/accept", isAuthenticated, async (req, res) => {
    const { requestId } = req.body;
    const request = await ChatRequest.findById(requestId);
    if (!request || !request.to.equals(req.user._id)) {
      return res.status(404).json({ error: "Request not found." });
    }

    request.status = "accepted";
    await request.save();

    let room = await ChatRoom.findOne({
      users: { $all: [request.from, request.to] },
      $expr: { $eq: [{ $size: "$users" }, 2] } // Ensure private
    });

    if (!room) {
      room = await ChatRoom.create({ users: [request.from, request.to], messages: [] });
    }

    // Notify sender
    const senderSocket = userSockets[request.from.toString()];
    if (senderSocket) {
      io.to(senderSocket).emit("chatRequestRemoved", request._id);
    }

    res.json({ message: "Chat request accepted.", roomId: room._id });
  });


  // POST api/chat/decline
  router.post("/decline", isAuthenticated, async (req, res) => {
    const { requestId } = req.body;
    const request = await ChatRequest.findById(requestId);
    if (!request || !request.to.equals(req.user._id)) return res.status(404).json({ error: "Request not found." });

    request.status = "declined";
    await request.save();

    // After accepting or declining a chat request
    if (userSockets[request.from.toString()]) {
      io.to(userSockets[request.from.toString()]).emit("chatRequestRemoved", request._id);
    }

    res.json({ message: "Chat request declined." });
  });

  // GET api/chat/pending
  router.get("/pending", isAuthenticated, async (req, res) => {
    const requests = await ChatRequest.find({ to: req.user._id, status: "pending" }).populate("from", "username");
    res.json({ requests });
  });

  // GET api/chat/room/:roomId
  router.get("/room/:roomId", isAuthenticated, async (req, res) => {

    const { roomId } = req.params;
    if (!roomId || roomId === "undefined") {
      return res.status(400).json({ error: "Missing or invalid roomId parameter" });
    }
    const room = await ChatRoom.findById(roomId)
      .populate("users", "username email")
      .populate("messages.sender", "username email");
    if (!room) return res.status(404).json({ error: "Room not found" });

    // Format messages with senderName for frontend
    const messages = room.messages.map(msg => ({
      _id: msg._id,
      sender: msg.sender?._id || msg.sender,
      senderName: msg.sender?.username || msg.sender?.email || "Unknown",
      text: msg.text,
      image: msg.image,
      timestamp: msg.timestamp,
    }));

    res.json({
      room: {
        _id: room._id,
        users: room.users,
        messages,
      }
    });
  });

  // POST api/chat/room/:chatRoomId/message
  router.post("/room/:chatRoomId/message", isAuthenticated, async (req, res) => {
    const { chatRoomId } = req.params;
    const { text, image } = req.body;

    if (!text?.trim() && !image) {
      return res.status(400).json({ error: "Message must include text or image" });
    }

    let room = await ChatRoom.findById(chatRoomId);
    if (!room) return res.status(404).json({ error: "Room not found" });

    if (!room.users.some(u => u.equals(req.user._id))) {
      return res.status(403).json({ error: "Not a participant in this room" });
    }

    const message = {
      sender: req.user._id,
      timestamp: new Date()
    };

    if (text?.trim()) message.text = text;
    if (image) message.image = image;

    // Push message and get updated room
    room = await ChatRoom.findByIdAndUpdate(
      chatRoomId,
      { $push: { messages: message } },
      { new: true }
    ).populate("messages.sender", "username email");

    // Get the last message with sender info
    const lastMsg = room.messages.at(-1);

    const formattedMsg = {
      _id: lastMsg._id,
      sender: lastMsg.sender?._id || lastMsg.sender,
      senderName: lastMsg.sender?.username || lastMsg.sender?.email || "Unknown",
      text: lastMsg.text,
      image: lastMsg.image,
      timestamp: lastMsg.timestamp,
      roomId: room._id
    };

    // Broadcast to all participants (including sender)
    room.users.forEach(userId => {
      const uid = userId.toString();
      const socketId = userSockets[uid];
      if (socketId) {
        io.to(socketId).emit("new_message", formattedMsg);
      }
    });

    // Respond with the new message only
    res.json({ message: formattedMsg });
  });

  // POST api/chat/room/:roomId/upload
  router.post("/room/:roomId/upload", isAuthenticated, upload.single("image"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });

    const imageUrl = `/uploads/chat/${req.file.filename}`;
    res.json({ imageUrl });
  });

  // GET api/chat/rooms
  router.get("/rooms", isAuthenticated, async (req, res) => {
    const allRooms = await ChatRoom.find({ users: req.user._id })
      .populate("group", "name")
      .populate("users", "username email")
      .populate("messages.sender", "username email");

    // Split rooms based on number of users
    const privateRooms = [];
    const groupRooms = [];

    allRooms.forEach(room => {
      const roomObj = room.toObject();
      if (roomObj.group) {
        roomObj.name = roomObj.group?.name?.trim() || `Group (${roomObj.users.length})`;
        groupRooms.push(roomObj);
      } else if (roomObj.users.length === 2) {
        privateRooms.push(roomObj);
      }
    });

    res.json({
      privateRooms,
      groupRooms
    });
  });

  // GET api/chat/requests
  router.get("/requests", isAuthenticated, async (req, res) => {
    const requests = await ChatRequest.find({ to: req.user._id, status: "pending" }).populate("from", "username email");
    res.json(Array.isArray(requests) ? requests : []);
  });

  return router;
};