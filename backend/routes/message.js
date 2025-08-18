const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const { Teacher, Student, Admin } = require('../models'); // adjust import if needed
const authMiddleware = require('../middleware/auth'); // adjust path if needed

// Fetch all messages related to the logged-in user
router.get('/me', authMiddleware, async (req, res) => {
  const userId = req.user._id;
  const userRole = req.user.role.charAt(0).toUpperCase() + req.user.role.slice(1); // 'Teacher', 'Student', 'Admin'
  try {
    const messages = await Message.find({
      $or: [
        { to: userId, toModel: userRole },
        { from: userId, fromModel: userRole }
      ]
    })
      .populate('from')
      .populate('to')
      .sort({ date: -1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Send a message
router.post('/send', authMiddleware, async (req, res) => {
  const { to, toModel, content } = req.body;
  if (!to || !toModel || !content) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  try {
    const message = new Message({
      from: req.user._id,
      fromModel: req.user.role.charAt(0).toUpperCase() + req.user.role.slice(1),
      to,
      toModel,
      content
    });
    await message.save();
    res.json(message);
  } catch (err) {
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Mark message as read
router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ error: 'Message not found' });
    msg.read = true;
    await msg.save();
    res.json(msg);
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

module.exports = router;
