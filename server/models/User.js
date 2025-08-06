const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
  googleId: { type: String, unique: true, sparse: true },
  email: { type: String, unique: true, sparse: true },
  password: { type: String }, //OAuth users does not require password
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  profilePicture: { type: String, default: "http://localhost:5000/n.jpg" },
  bio: { type: String, default: "", maxlength: 300 },
},{ timestamps: true });

userSchema.index({bio: 1, type: String, maxlength: 300});

module.exports = mongoose.model("User", userSchema);