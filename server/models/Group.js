const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  isPublic: { type: Boolean, default: true },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  joinRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  chatRoom: { type: mongoose.Schema.Types.ObjectId, ref: "ChatRoom" },
  terms: { type: String }, 
  termsAccepted: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  blacklist: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],         
  kickTimestamps: { type: Map, of: Date },                                    
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Group", groupSchema);