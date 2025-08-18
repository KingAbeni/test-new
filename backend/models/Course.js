const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  startDate: { type: Date, required: true },
  status: { type: String, enum: ['active', 'archived'], default: 'active' },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
  tags: [{ type: String }],
  enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  isFree: { type: Boolean, default: true },
  price: { type: Number, default: 0 },
  reviews: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
    rating: { type: Number, min: 1, max: 5 },
    comment: String,
    date: { type: Date, default: Date.now }
  }],
  picture: { type: String , default: null }, // URL or local path
  materials: [{
    filename: String,
    originalname: String,
    path: String,
    mimetype: String,
    uploadDate: { type: Date, default: Date.now }
  }],
  liveSession: {
    url: String,
    startedAt: Date,
    // Optionally add more fields (e.g., endedAt)
  }
});

module.exports = mongoose.model('Course', CourseSchema);
