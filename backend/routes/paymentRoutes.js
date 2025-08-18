const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const Payment = require('../models/Payment');
const Course = require('../models/Course');
const auth = require('../middleware/auth');
const stripe = require('stripe')('pk_test_51RirIIQLAzloNWZ6nLYtlmuQQbG0ERVIIb7BBWhhuv1wwUHH1y4ZX25PJwQr5TFekhy4O3kO48nwrm0RTxx72ra4003ZSQTtg2');

// POST /api/payments/stripe
router.post('/stripe', paymentController.createStripePayment);

// GET /api/payments - Student: list their payments
router.get('/', auth('student'), async (req, res) => {
  const payments = await Payment.find({ student: req.user.id })
    .populate('course', 'name')
    .sort({ paymentDate: -1 });
  // Format for frontend
  res.json(payments.map(p => ({
    id: p._id,
    courseName: p.course?.name || '',
    amount: p.amount,
    status: p.status,
    date: p.paymentDate,
  })));
});

// GET /api/earnings - Teacher: list their earnings
router.get('/earnings', auth('teacher'), async (req, res) => {
  // Find courses taught by this teacher
  const courses = await Course.find({ instructor: req.user.id });
  const courseIds = courses.map(c => c._id);
  const payments = await Payment.find({ course: { $in: courseIds } })
    .populate('course', 'name')
    .sort({ paymentDate: -1 });
  res.json(payments.map(p => ({
    id: p._id,
    courseName: p.course?.name || '',
    amount: p.amount,
    status: p.status,
    date: p.paymentDate,
    students: courses.find(c => c._id.equals(p.course))?.enrolledStudents?.length || 0
  })));
});

// GET /api/payments/stripe-key
router.get('/stripe-key', (req, res) => {
  // Return the Stripe publishable key, NOT the secret key!
  res.json({ publishableKey: 'pk_test_51RirIIQLAzloNWZ6nLYtlmuQQbG0ERVIIb7BBWhhuv1wwUHH1y4ZX25PJwQr5TFekhy4O3kO48nwrm0RTxx72ra4003ZSQTtg2' });
});

module.exports = router;
