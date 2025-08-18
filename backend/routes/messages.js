const express = require('express');
const Message = require('../models/Message');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Admin = require('../models/Admin');
const auth = require('../middleware/auth');
const nodemailer = require('nodemailer');

const router = express.Router();

// Configure Nodemailer with your Ethereal credentials
const transporter = nodemailer.createTransport({
  host: 'smtp.ethereal.email',
  port: 587,
  auth: {
    user: 'bella.ohara92@ethereal.email',
    pass: 'h54APNh31eN19zj8X7'
  }
});

// Helper to get user email by model and id
async function getUserEmail(model, id) {
  if (model === 'Teacher') {
    const user = await Teacher.findById(id);
    return user?.email;
  }
  if (model === 'Student') {
    const user = await Student.findById(id);
    return user?.email;
  }
  if (model === 'Admin') {
    const user = await Admin.findById(id);
    return user?.email;
  }
  return null;
}

// Send a message (and email)
router.post('/', auth(), async (req, res) => {
  const { to, toModel, content } = req.body;
  if (!to || !toModel || !content) return res.status(400).json({ error: 'Missing fields' });
  const message = new Message({
    from: req.user.id,
    fromModel: req.user.role.charAt(0).toUpperCase() + req.user.role.slice(1),
    to,
    toModel,
    content
  });
  await message.save();

  // Send email notification
  const recipientEmail = await getUserEmail(toModel, to);
  if (recipientEmail) {
    transporter.sendMail({
      from: '"Tutoring Platform" <bella.ohara92@ethereal.email>',
      to: recipientEmail,
      subject: 'New Message Notification',
      text: `You have received a new message: "${content}"`
    }, (err, info) => {
      if (err) {
        console.error('Nodemailer error:', err); // Log error for debugging
        // Optionally, you can return a response here if you want to notify the frontend
        // return res.status(500).json({ error: 'Failed to send email. Please check your SMTP credentials and network.' });
      } else {
        console.log('Ethereal email preview URL:', nodemailer.getTestMessageUrl(info));
      }
    });
  }

  res.json({ message: 'Message sent' });
});

// Get received messages
router.get('/inbox', auth(), async (req, res) => {
  const messages = await Message.find({ to: req.user.id, toModel: req.user.role.charAt(0).toUpperCase() + req.user.role.slice(1) })
    .populate('from', 'name surname')
    .sort({ date: -1 });
  res.json(messages);
});

// Get sent messages
router.get('/sent', auth(), async (req, res) => {
  const messages = await Message.find({ from: req.user.id, fromModel: req.user.role.charAt(0).toUpperCase() + req.user.role.slice(1) })
    .populate('to', 'name surname')
    .sort({ date: -1 });
  res.json(messages);
});
module.exports = router;
