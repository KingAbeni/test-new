const express = require('express');
const Admin = require('../models/Admin');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Course = require('../models/Course');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const auth = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = 'yourSecretKey';

function isStrongPassword(password) {
  const minLength = 7;
  const hasUppercase = /[A-Z]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  return password.length >= minLength && hasUppercase && hasSpecial;
}

// Admin login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  console.log('Login attempt:', { email });

  const admin = await Admin.findOne({ email });
  if (!admin) {
    console.log('Login failed: Email not found:', email);
    return res.status(400).json({ error: 'Admin not found' });
  }

  // Log the hashed password for debugging
  console.log('Admin:', admin.name, 'is connected with email:', email);


  const isMatch = await bcrypt.compare(password, admin.password);
  console.log('bcrypt.compare result:', isMatch);
  if (!isMatch) {
    console.log('Login failed: Wrong password for email:', email);
    return res.status(400).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: admin._id, role: 'admin' }, JWT_SECRET, { expiresIn: '2h' });
  console.log('Admin login successful:', email);
  res.json({ token, role: 'admin', name: admin.name });
});

// Create another admin (only admins can do this)
router.post('/create', auth('admin'), async (req, res) => {
  const { email, name, surname, password } = req.body;

  if (!isStrongPassword(password)) {
    return res.status(400).json({
      error: 'Password must be at least 7 characters, include an uppercase letter and a special character.'
    });
  }

  const existing = await Admin.findOne({ email });
  if (existing) return res.status(400).json({ error: 'Email already exists' });

  const newAdmin = new Admin({ email, name, surname, password });
  await newAdmin.save();
  res.status(201).json({ message: 'Admin created' });
});

// List all admins with pagination
router.get('/all', auth('admin'), async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const admins = await Admin.find({}, '-password')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(admins);
});

// Update admin (self or others)
router.put('/:id', auth('admin'), async (req, res) => {
  const { id } = req.params;
  const update = { ...req.body };
  if (update.password) {
    if (!isStrongPassword(update.password)) {
      return res.status(400).json({
        error: 'Password must be at least 7 characters, include an uppercase letter and a special character.'
      });
    }
    // Remove manual hashing, let pre-save handle it
    // update.password = await bcrypt.hash(update.password, 10);
  }
  const admin = await Admin.findById(id);
  if (!admin) return res.status(404).json({ error: 'Admin not found' });
  Object.assign(admin, update);
  await admin.save();
  res.json({ message: 'Admin updated', admin: { ...admin.toObject(), password: undefined } });
});

// Delete admin
router.delete('/:id', auth('admin'), async (req, res) => {
  const { id } = req.params;
  if (req.user.id === id) return res.status(400).json({ error: "You can't delete yourself" });
  const admin = await Admin.findByIdAndDelete(id);
  if (!admin) return res.status(404).json({ error: 'Admin not found' });
  res.json({ message: 'Admin deleted' });
});

// --- Admin control over Teachers ---
router.get('/teachers', auth('admin'), async (req, res) => {
  const { page = 1, limit = 10, name } = req.query;
  const filter = name ? { name: new RegExp(name, 'i') } : {};
  const teachers = await Teacher.find(filter, '-password')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(teachers);
});

router.delete('/teachers/:id', auth('admin'), async (req, res) => {
  const teacher = await Teacher.findByIdAndDelete(req.params.id);
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
  res.json({ message: 'Teacher deleted' });
});

// Admin updates a teacher
router.put('/teachers/:id', auth('admin'), async (req, res) => {
  const update = { ...req.body };
  delete update.password;
  const teacher = await Teacher.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
  res.json(teacher);
});

// --- Admin control over Students ---
router.get('/students', auth('admin'), async (req, res) => {
  const { page = 1, limit = 10, name } = req.query;
  const filter = name ? { name: new RegExp(name, 'i') } : {};
  const students = await Student.find(filter, '-password')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(students);
});

router.delete('/students/:id', auth('admin'), async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json({ message: 'Student deleted' });
});

// Admin updates a student
router.put('/students/:id', auth('admin'), async (req, res) => {
  const update = { ...req.body };
  delete update.password;
  const student = await Student.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json(student);
});

// --- Admin control over Courses ---
router.get('/courses', auth('admin'), async (req, res) => {
  const { page = 1, limit = 10, name, status } = req.query;
  const filter = {};
  if (name) filter.name = new RegExp(name, 'i');
  if (status) filter.status = status;
  const courses = await Course.find(filter)
    .populate('instructor')
    .populate('enrolledStudents')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(courses);
});

router.delete('/courses/:id', auth('admin'), async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json({ message: 'Course deleted' });
});

// Teacher profile as seen by student (details + active courses)
router.get('/teachers/:id/profile', auth('student'), async (req, res) => {
  const teacher = await Teacher.findById(req.params.id, '-password');
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });
  const activeCourses = await Course.find({ instructor: teacher._id, status: 'active' })
    .populate('instructor')
    .populate('enrolledStudents');
  res.json({
    ...teacher.toObject(),
    activeCourses
  });
});

// Student profile as seen by teacher (basic info + completed courses)
router.get('/students/:id/profile', auth('teacher'), async (req, res) => {
  const student = await Student.findById(req.params.id, '-password');
  if (!student) return res.status(404).json({ error: 'Student not found' });
  const completedCourses = await Course.find({ enrolledStudents: student._id, status: 'archived' })
    .populate('instructor')
    .populate('enrolledStudents');
  res.json({
    ...student.toObject(),
    completedCourses
  });
});

// Admin changes own password (must provide current password)
router.post('/me/password', auth('admin'), async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password required' });
  }
  const admin = await Admin.findById(req.user.id);
  if (!admin) return res.status(404).json({ error: 'Admin not found' });
  const match = await bcrypt.compare(currentPassword, admin.password);
  if (!match) return res.status(400).json({ error: 'Current password is incorrect' });
  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({
      error: 'Password must be at least 7 characters, include an uppercase letter and a special character.'
    });
  }
  admin.password = newPassword;
  await admin.save();
  res.json({ message: 'Password updated' });
});

module.exports = router;