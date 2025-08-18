const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
  paymentDate: { type: Date, default: Date.now },
  // Optionally add more fields (e.g., transactionId, paymentMethod)
});

module.exports = mongoose.model('Payment', PaymentSchema);
// This schema defines a Payment model with fields for student, course, amount, status, and payment date.