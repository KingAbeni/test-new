const express = require('express');
const jwt = require('jsonwebtoken');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const auth = require('../middleware/auth');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const multer = require('multer');

const router = express.Router();
const JWT_SECRET = 'yourSecretKey';
const upload = multer({ dest: path.join(__dirname, '../uploads/') });

function isStrongPassword(password) {
  // Check password strength: min 7 chars, at least one uppercase, one special char
  const minLength = 7;
  const hasUppercase = /[A-Z]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  return password.length >= minLength && hasUppercase && hasSpecial;
}

// In-memory store for reset tokens (for demo; use DB/Redis in production)
const resetTokens = {};

// Configure Nodemailer with your Ethereal credentials
const transporter = nodemailer.createTransport({
  host: 'smtp.ethereal.email',
  port: 587,
  auth: {
    user: 'josefina.halvorson84@ethereal.email',
    pass: 'uAPUjUQ1DvMuSEnAjS'
  }
});

// User signup (student or teacher)
router.post('/signup/:role', async (req, res) => {
  const { role } = req.params;
  const data = req.body;

  if (!isStrongPassword(data.password)) {
    return res.status(400).json({
      error: 'Password must be at least 7 characters, include an uppercase letter and a special character.'
    });
  }

  const UserModel = role === 'teacher' ? Teacher : Student;
  const existing = await UserModel.findOne({ email: data.email });
  if (existing) return res.status(400).json({ error: 'Email already in use' });

  const user = new UserModel(data);
  await user.save();
  res.json({ message: `${role} registered successfully` });
});

// User login (student or teacher)
router.post('/login/:role', async (req, res) => {
  const { role } = req.params;
  const { email, password } = req.body;

  const UserModel = role === 'teacher' ? Teacher : Student;
  const user = await UserModel.findOne({ email });
  if (!user) return res.status(400).json({ error: 'User not found' });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ id: user._id, role }, JWT_SECRET, { expiresIn: '2h' });
  // Exclude password from user data
  const userData = user.toObject();
  delete userData.password;
  res.json({ token, user: userData, role });
});

// Get student self-profile (no password)
router.get('/student/me', auth('student'), async (req, res) => {
  const student = await Student.findById(req.user.id, '-password');
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json(student);
});

// Update student self-profile (except password)
router.put('/student/me', auth('student'), async (req, res) => {
  const update = { ...req.body };
  delete update.password;
  const student = await Student.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true });
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json(student);
});

// Student changes own password (must provide current password)
router.post('/student/me/password', auth('student'), async (req, res) => {
  // Require current and new password in body
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password required' });
  }
  // Find student by ID
  const student = await Student.findById(req.user.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  // Check current password
  const match = await bcrypt.compare(currentPassword, student.password);
  if (!match) return res.status(400).json({ error: 'Current password is incorrect' });
  // Validate new password strength
  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      error: 'Password must be at least 7 characters, include an uppercase letter and a special character.'
    });
  }
  // Set and save new password
  student.password = newPassword;
  await student.save();
  res.json({ message: 'Password updated' });
});

// Get teacher self-profile (no password)
router.get('/teacher/me', auth('teacher'), async (req, res) => {
  const teacher = await Teacher.findById(req.user.id, '-password');
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
  res.json(teacher);
});

// Update teacher self-profile (except password)
router.put('/teacher/me', auth('teacher'), async (req, res) => {
  const update = { ...req.body };
  delete update.password;
  const teacher = await Teacher.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true });
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
  res.json(teacher);
});

// Teacher changes own password (must provide current password)
router.post('/teacher/me/password', auth('teacher'), async (req, res) => {
  // Require current and new password in body
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password required' });
  }
  // Find teacher by ID
  const teacher = await Teacher.findById(req.user.id);
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
  // Check current password
  const match = await bcrypt.compare(currentPassword, teacher.password);
  if (!match) return res.status(400).json({ error: 'Current password is incorrect' });
  // Validate new password strength
  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      error: 'Password must be at least 7 characters, include an uppercase letter and a special character.'
    });
  }
  // Set and save new password
  teacher.password = newPassword;
  await teacher.save();
  res.json({ message: 'Password updated' });
});

// Forgot password (send reset token to email)
router.post('/forgot-password/:role', async (req, res) => {
  const { role } = req.params;
  const { email } = req.body;
  const UserModel = role === 'teacher' ? Teacher : Student;
  const user = await UserModel.findOne({ email });
  if (!user) return res.status(400).json({ error: 'User not found' });
  const token = crypto.randomBytes(20).toString('hex');
  resetTokens[token] = { id: user._id.toString(), role, expires: Date.now() + 3600000 };

  // Send token by email using Nodemailer
  try {
    const info = await transporter.sendMail({
      from: '"Tutoring Platform" <josefina.halvorson84@ethereal.email>',
      to: email,
      subject: 'Password Reset Request',
      text: `You requested a password reset. Use this token to reset your password: ${token}`
    });
    // Log the Ethereal preview URL
    console.log('Ethereal email preview URL:', nodemailer.getTestMessageUrl(info));
  } catch (err) {
    console.error('Nodemailer error:', err); // <-- log the error for debugging
    return res.status(500).json({ error: 'Failed to send email. Please check your SMTP credentials and network.' });
  }

  // For testing, you may still return the token in the response
  res.json({ message: 'Reset token sent to email', token });
});

// Reset password with token
router.post('/reset-password/:role', async (req, res) => {
  const { role } = req.params;
  const { token, newPassword } = req.body;
  if (!resetTokens[token] || resetTokens[token].role !== role || resetTokens[token].expires < Date.now()) {
    return res.status(400).json({ error: 'Invalid or expired token' });
  }
  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      error: 'Password must be at least 7 characters, include an uppercase letter and a special character.'
    });
  }
  const UserModel = role === 'teacher' ? Teacher : Student;
  const user = await UserModel.findById(resetTokens[token].id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.password = newPassword;
  await user.save();
  delete resetTokens[token];
  res.json({ message: 'Password reset successful' });
});

// Upload profile picture (student) - file or URL
router.post('/student/me/profile-picture', auth('student'), upload.single('image'), async (req, res) => {
  let profilePicture;
  if (req.file) {
    profilePicture = `/uploads/${req.file.filename}`;
  } else if (req.body.url) {
    profilePicture = req.body.url;
  } else {
    return res.status(400).json({ error: 'Image file or URL required' });
  }
  const student = await Student.findByIdAndUpdate(req.user.id, { profilePicture }, { new: true });
  res.json({ message: 'Profile picture updated', profilePicture: student.profilePicture });
});

// Upload profile picture (teacher) - file or URL
router.post('/teacher/me/profile-picture', auth('teacher'), upload.single('image'), async (req, res) => {
  let profilePicture;
  if (req.file) {
    profilePicture = `/uploads/${req.file.filename}`;
  } else if (req.body.url) {
    profilePicture = req.body.url;
  } else {
    return res.status(400).json({ error: 'Image file or URL required' });
  }
  const teacher = await Teacher.findByIdAndUpdate(req.user.id, { profilePicture }, { new: true });
  res.json({ message: 'Profile picture updated', profilePicture: teacher.profilePicture });
});

// Delete student profile picture
router.delete('/student/me/profile-picture', auth('student'), async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.user.id, { profilePicture: null }, { new: true });
  res.json({ message: 'Profile picture deleted', profilePicture: student.profilePicture });
});

// Delete teacher profile picture
router.delete('/teacher/me/profile-picture', auth('teacher'), async (req, res) => {
  const teacher = await Teacher.findByIdAndUpdate(req.user.id, { profilePicture: null }, { new: true });
  res.json({ message: 'Profile picture deleted', profilePicture: teacher.profilePicture });
});

// Student deletes own account
router.delete('/student/me', auth('student'), async (req, res) => {
  await Student.findByIdAndDelete(req.user.id);
  res.json({ message: 'Account deleted' });
});

// Teacher deletes own account
router.delete('/teacher/me', auth('teacher'), async (req, res) => {
  await Teacher.findByIdAndDelete(req.user.id);
  res.json({ message: 'Account deleted' });
});

module.exports = router;
