const express = require("express");
const router = express.Router();
const Group = require("../models/Group");
const Post = require("../models/Post");
const { hasKickExpired, autoUnbanExpiredKicks } = require("../utils/groupManagement");
const ChatRoom = require("../models/ChatRoom");
const { isAuthenticated } = require("../middleware/auth");
const multer = require("multer");
const path = require("path");

// Multer storage setup (store in /uploads)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "../uploads"));
  },
  filename: function (req, file, cb) {
    // Filename: groupId-timestamp-originalname
    cb(null, `${req.params.groupId}-${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// POST /api/groups
router.post("/", isAuthenticated, async (req, res) => {
  try {
    const { name, description, isPublic } = req.body;
    if (!name) return res.status(400).json({ error: "Group name is required" });

    let group = new Group({
      name,
      description,
      isPublic,
      creator: req.user._id,
      members: [req.user._id]
    });

    await group.save();

    const chatRoom = new ChatRoom({
      group: group._id,
      users: [req.user._id],
      messages: []
    });

    await chatRoom.save();

    group.chatRoom = chatRoom._id;
    await group.save();

    group = await Group.findById(group._id)
      .populate("creator", "username email profilePicture")
      .populate("members", "username email profilePicture");

    res.json({
      success: true,
      message: "Group created",
      group: group.toObject(),
      chatRoomId: chatRoom._id
    });

  } catch (err) {
    console.error("Create group error:", err);
    res.status(500).json({ error: "Failed to create group" });
  }
});

// GET /api/groups/all
router.get("/all", isAuthenticated, async (req, res) => {
  try {
    const groups = await Group.find({})
      .populate('creator', 'username');
    res.json({ groups });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch groups" });
  }
});

// GET /api/groups/join-requests
router.get("/join-requests", isAuthenticated, async (req, res) => {
  try {
    const groups = await Group.find({ creator: req.user._id }).populate("joinRequests", "username email");
    const requests = [];
    groups.forEach(group => {
      group.joinRequests.forEach(user => {
        requests.push({
          _id: `${group._id}_${user._id}`,
          from: user,
          group: { _id: group._id, name: group.name }
        });
      });
    });
    res.json(requests);
  } catch (err) {
    console.error("Error in /join-requests:", err);
    res.status(500).json({ error: "Failed to fetch join requests" });
  }
});

// GET /api/groups/my
router.get("/my", isAuthenticated, async (req, res) => {
  const groups = await Group.find({ members: req.user._id });
  res.json({ groups });
});

// GET /api/groups/owned
router.get("/owned", isAuthenticated, async (req, res) => {
  try {
    const groups = await Group.find({ creator: req.user._id });
    res.json({ groups });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch owned groups" });
  }
});

// GET /api/groups/:groupId
router.get("/:groupId", isAuthenticated, async (req, res) => {
  try {
    let query = Group.findById(req.params.groupId);

    // Conditional population
    if (req.query.populateMembers === "true") {
      query = query
        .populate("members", "username email profilePicture")
 //       .populate("chatRoom");
    }

    let group = await query;
    if (!group) return res.status(404).json({ error: "Group not found" });

    await autoUnbanExpiredKicks(group);

    res.json({ group });
  } catch (err) {
    console.error("Group fetch error:", err);
    res.status(500).json({ error: "Failed to fetch group" });
  }
});

// POST /api/groups/:groupId/request
router.post("/:groupId/request", isAuthenticated, async (req, res) => {
  const group = await Group.findById(req.params.groupId);
  if (!group || group.isPublic) return res.status(400).json({ error: "Invalid group" });
  if (group.joinRequests.includes(req.user._id) || group.members.includes(req.user._id))
    return res.status(400).json({ error: "Already requested or member" });
  group.joinRequests.push(req.user._id);
  await group.save();
  res.json({ success: true });
});

// POST /api/groups/:groupId/join
router.post("/:groupId/join", isAuthenticated, async (req, res) => {
  const group = await Group.findById(req.params.groupId);
  if (!group || !group.isPublic) return res.status(400).json({ error: "Invalid group" });
  if (group.members.includes(req.user._id))
    return res.status(400).json({ error: "Already a member" });
  group.members.push(req.user._id);
  await group.save();
  res.json({ success: true });
});

// POST /api/groups/:groupId/approve
router.post("/:groupId/approve", isAuthenticated, async (req, res) => {
  const group = await Group.findById(req.params.groupId);
  if (!group || !group.creator.equals(req.user._id)) return res.status(403).json({ error: "Forbidden" });
  const { userId } = req.body;
  const idx = group.joinRequests.indexOf(userId);
  if (idx === -1) return res.status(400).json({ error: "No such request" });
  group.joinRequests.splice(idx, 1);
  group.members.push(userId);
  await group.save();
  res.json({ success: true });
});

// POST /api/groups/:groupId/leave
router.post("/:groupId/leave", isAuthenticated, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    // Prevent owner from leaving their own group
    if (group.creator.equals(req.user._id)) {
      return res.status(400).json({ error: "Owner cannot leave their own group." });
    }

    // Remove user from members array
    const before = group.members.length;
    group.members = group.members.filter(
      m => m.toString() !== req.user._id.toString()
    );
    if (group.members.length === before) {
      return res.status(400).json({ error: "You are not a member of this group." });
    }

    await group.save();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to leave group" });
  }
});

// POST /api/groups/join-requests/accept
router.post("/join-requests/accept", isAuthenticated, async (req, res) => {
  try {
    const { requestId } = req.body; // requestId is `${groupId}_${userId}`
    const [groupId, userId] = requestId.split("_");
    const group = await Group.findById(groupId);
    if (!group || !group.creator.equals(req.user._id)) return res.status(403).json({ error: "Forbidden" });

    // Remove from joinRequests and add to members
    const idx = group.joinRequests.findIndex(id => id.toString() === userId);
    if (idx === -1) return res.status(400).json({ error: "No such request" });
    group.joinRequests.splice(idx, 1);
    if (!group.members.includes(userId)) group.members.push(userId);
    await group.save();

    // Emit socket event to the user who was accepted (optional)
    if (req.app.get("io") && req.app.get("userSockets") && req.app.get("userSockets")[userId]) {
      req.app.get("io").to(req.app.get("userSockets")[userId]).emit("groupJoinRequestRemoved", requestId);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to accept join request" });
  }
});

// POST /api/groups/join-requests/decline
router.post("/join-requests/decline", isAuthenticated, async (req, res) => {
  try {
    const { requestId } = req.body; // requestId is `${groupId}_${userId}`
    const [groupId, userId] = requestId.split("_");
    const group = await Group.findById(groupId);
    if (!group || !group.creator.equals(req.user._id)) return res.status(403).json({ error: "Forbidden" });

    // Remove from joinRequests
    const idx = group.joinRequests.findIndex(id => id.toString() === userId);
    if (idx === -1) return res.status(400).json({ error: "No such request" });
    group.joinRequests.splice(idx, 1);
    await group.save();

    // Emit socket event to the user who was declined (optional)
    if (req.app.get("io") && req.app.get("userSockets") && req.app.get("userSockets")[userId]) {
      req.app.get("io").to(req.app.get("userSockets")[userId]).emit("groupJoinRequestRemoved", requestId);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to decline join request" });
  }
});

// DELETE /api/groups/:groupId
router.delete("/:groupId", isAuthenticated, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (!group.creator.equals(req.user._id)) {
      return res.status(403).json({ error: "Only the group owner can delete this group." });
    }

    if (group.chatRoom) {
      await ChatRoom.deleteOne({ _id: group.chatRoom });
    }

    await group.deleteOne();

    res.json({ success: true, message: "Group and associated chat room deleted." });

  } catch (err) {
    console.error("Delete group error:", err);
    res.status(500).json({ error: "Failed to delete group" });
  }
});


// PATCH /api/groups/:groupId
router.patch("/:groupId", isAuthenticated, async (req, res) => {
  try {
    const groupId = req.params.groupId;
    const { name, description, isPublic } = req.body;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    // Update group fields
    group.name = name;
    group.description = description;
    group.isPublic = Boolean(isPublic); // Convert string to boolean

    await group.save();
    res.json({ group });
  } catch (err) {
    res.status(500).json({ error: "Failed to update group" });
  }
});

// POST /api/groups/:groupId/posts
router.post("/:groupId/posts", isAuthenticated, upload.single("image"), async (req, res) => {
  try {
    const { habitId, content } = req.body;
    let imageUrl = null;
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });
    const isMember = group.members.some(
      m => m.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ error: "You must be a group member to post." });
    }
    const post = await Post.create({
      group: group._id,
      user: req.user._id,
      habit: habitId,
      content,
      image: imageUrl,
      createdAt: new Date()
    });
    res.json({ post });
  } catch (err) {
    console.error("Error creating group post:", err);
    res.status(500).json({ error: "Failed to create post" });
  }
}
);

// GET /api/groups/:groupId/posts
router.get("/:groupId/posts", isAuthenticated, async (req, res) => {
  try {
    const posts = await Post.find({ group: req.params.groupId })
      .populate("user", "username")
      .populate("habit", "name")
      .sort({ createdAt: -1 });
    res.json({ posts });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch posts" });
  }
});

// POST /api/groups/:groupId/terms
router.post("/:groupId/terms", isAuthenticated, async (req, res) => {
  const group = await Group.findById(req.params.groupId);
  if (!group) {
    console.log("Group not found for terms update");
    return res.status(404).json({ error: "Group not found" });
  }

  if (!group.creator.equals(req.user._id))
    return res.status(403).json({ error: "Only the group owner can update terms" });

  group.terms = req.body.terms;
  await group.save();
  res.json({ success: true });
});

router.get("/:groupId/terms", isAuthenticated, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId)
      .select("terms termsAccepted members creator")
      .populate("members", "_id")
      .populate("creator", "_id");

    if (!group) return res.status(404).json({ error: "Group not found" });

    res.json({
      terms: group.terms || "",
      termsAccepted: group.termsAccepted || [],
      members: group.members || [],
      creator: group.creator || null
    });
  } catch (err) {
    console.error("Error fetching terms:", err);
    res.status(500).json({ error: "Failed to fetch group terms" });
  }
});

// POST /api/groups/:groupId/agreeTerms
router.post("/:groupId/agreeTerms", isAuthenticated, async (req, res) => {
  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  if (!group.termsAccepted.includes(req.user._id)) {
    group.termsAccepted.push(req.user._id);
  }
  const userId = req.user._id.toString();
  const chatRoom = await ChatRoom.findById(group.chatRoom._id);

  if (!chatRoom) {
    return res.status(404).json({ error: "ChatRoom not found" });
  }

  if (!Array.isArray(chatRoom.users)) {
    chatRoom.users = [];
  }

  if (!chatRoom.users.map(id => id.toString()).includes(userId)) {
    chatRoom.users.push(userId);
    await chatRoom.save();
  }

  await group.save();

  res.json({ success: true });
});

// POST /api/groups/:groupId/kick/:userId
router.post("/:groupId/kick/:userId", isAuthenticated, async (req, res) => {
  try {
    const { groupId, userId } = req.params;
    const group = await Group.findById(groupId);

    if (!group) return res.status(404).json({ error: "Group not found" });
    if (!group.creator.equals(req.user._id)) return res.status(403).json({ error: "Unauthorized" });

    group.members.pull(userId);
    group.blacklist.push(userId);
    group.kickTimestamps.set(userId, new Date());

    await group.save();
    res.json({ success: true, message: "User kicked and temporarily blacklisted." });
  } catch (err) {
    console.error("Kick error:", err);
    res.status(500).json({ error: "Failed to kick user" });
  }
});

// POST /api/groups/:groupId/blacklist/:userId
router.post("/:groupId/blacklist/:userId", isAuthenticated, async (req, res) => {
  try {
    const { groupId, userId } = req.params;
    const group = await Group.findById(groupId);

    if (!group) return res.status(404).json({ error: "Group not found" });
    if (!group.creator.equals(req.user._id)) return res.status(403).json({ error: "Unauthorized" });

    if (!group.blacklist.includes(userId)) {
      group.blacklist.push(userId);
      group.kickTimestamps.delete(userId); // 🔥 Remove timed block
    }

    await group.save();
    res.json({ success: true, message: "User blacklisted." });
  } catch (err) {
    console.error("Blacklist error:", err);
    res.status(500).json({ error: "Failed to blacklist user" });
  }
});

// POST /api/groups/:groupId/unblacklist/:userId
router.post("/:groupId/unblacklist/:userId", isAuthenticated, async (req, res) => {
  try {
    const { groupId, userId } = req.params;
    const group = await Group.findById(groupId);

    if (!group) return res.status(404).json({ error: "Group not found" });
    if (!group.creator.equals(req.user._id)) return res.status(403).json({ error: "Unauthorized" });

    group.blacklist.pull(userId);
    group.kickTimestamps.delete(userId);

    await group.save();
    res.json({ success: true, message: "User removed from blacklist." });
  } catch (err) {
    console.error("Unblacklist error:", err);
    res.status(500).json({ error: "Failed to unblacklist user" });
  }
});

module.exports = router;