const bcrypt = require("bcrypt");
const User = require("../models/User");

async function createUser({ username, email, password, provider = "local", googleId }) {
  const existing = await User.findOne({ email });
  if (existing) throw new Error("User already exists");

  const userData = {
    username,
    email,
    provider,
    ...(googleId && { googleId }),
  };

  if (provider === "local") {
    userData.password = await bcrypt.hash(password, 10);
  }

  return await User.create(userData);
}

module.exports = createUser;