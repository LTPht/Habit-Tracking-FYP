const mongoose = require("mongoose");

const chatRoomSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: "Group"},
  users: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  messages: [{
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    text: String,
    image: String,
    timestamp: { type: Date, default: Date.now }
  }]
});

module.exports = mongoose.model("ChatRoom", chatRoomSchema);