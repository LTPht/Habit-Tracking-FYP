const mongoose = require("mongoose");

const chatRequestSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "accepted", "declined"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
  requestMessage: { type: String, maxlength: 500 },
  attempts: { type: Number, default: 1 }
});

module.exports = mongoose.model("ChatRequest", chatRequestSchema);