const express = require("express");
const router = express.Router({ mergeParams: true });
const Post = require("../models/Post");
const Habit = require("../models/Habit");
const Group = require("../models/Group");
const { isAuthenticated } = require("../middleware/auth");

// Get all posts for a group
router.get("/", isAuthenticated, async (req, res) => {
  try {
    const posts = await Post.find({ group: req.params.groupId })
      .populate("user", "username")
      .populate("habit", "name")
      .populate("comments.user", "username _id")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ posts });
    console.log("Posts", posts);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch posts" });
  }
});

// Create a new post in a group
router.post("/", isAuthenticated, async (req, res) => {
  try {
    const { habitId, content } = req.body;
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    const post = await Post.create({
      group: req.params.groupId,
      user: req.user._id,
      habit: habitId,
      content,
    });
    await post.populate("user", "username");
    await post.populate("habit", "name");
    res.status(201).json({ post });
  } catch (err) {
    res.status(500).json({ error: "Failed to create post" });
  }
});

// Like a post
router.post("/:postId/like", isAuthenticated, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (!post.likes.includes(req.user._id)) post.likes.push(req.user._id);
    post.dislikes = post.dislikes.filter(id => id.toString() !== req.user._id.toString());
    await post.save();
    res.json({ likes: post.likes.length });
  } catch (err) {
    res.status(500).json({ error: "Failed to like post" });
  }
});

// Dislike a post
router.post("/:postId/dislike", isAuthenticated, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (!post.dislikes.includes(req.user._id)) post.dislikes.push(req.user._id);
    post.likes = post.likes.filter(id => id.toString() !== req.user._id.toString());
    await post.save();
    res.json({ dislikes: post.dislikes.length });
  } catch (err) {
    res.status(500).json({ error: "Failed to dislike post" });
  }
});

// Add a comment to a post
router.post("/:postId/comment", isAuthenticated, async (req, res) => {
  try {
    const { comment } = req.body;
    const post = await Post.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });

    post.comments.push({ user: req.user._id, text: comment });
    await post.save();

    res.status(200).json({ message: "Comment added successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to add comment" });
  }
});

module.exports = router;