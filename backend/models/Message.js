const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, refPath: 'fromModel', required: true },
  fromModel: { type: String, enum: ['Teacher', 'Student', 'Admin'], required: true },
  to: { type: mongoose.Schema.Types.ObjectId, refPath: 'toModel', required: true },
  toModel: { type: String, enum: ['Teacher', 'Student', 'Admin'], required: true },
  content: { type: String, required: true },
  date: { type: Date, default: Date.now },
  read: { type: Boolean, default: false }
});

module.exports = mongoose.model('Message', MessageSchema);
