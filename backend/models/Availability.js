const mongoose = require('mongoose');

const AvailabilitySchema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
  start: { type: Date, required: true },
  end: { type: Date, required: true },
  // Optionally, add a status or notes field
});

module.exports = mongoose.model('Availability', AvailabilitySchema);
