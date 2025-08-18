const express = require('express');
const Availability = require('../models/Availability');
const Teacher = require('../models/Teacher');
const auth = require('../middleware/auth');

const router = express.Router();

// Teacher creates a new availability slot
router.post('/', auth('teacher'), async (req, res) => {
  const { start, end } = req.body;
  if (!start || !end) return res.status(400).json({ error: 'Start and end required' });
  if (new Date(start) >= new Date(end)) return res.status(400).json({ error: 'End must be after start' });

  const slot = new Availability({
    teacher: req.user.id,
    start,
    end
  });
  await slot.save();
  res.status(201).json(slot);
});

// Teacher updates their own slot
router.put('/:id', auth('teacher'), async (req, res) => {
  const slot = await Availability.findById(req.params.id);
  if (!slot || slot.teacher.toString() !== req.user.id) return res.sendStatus(403);

  const { start, end } = req.body;
  if (start) slot.start = start;
  if (end) slot.end = end;
  await slot.save();
  res.json(slot);
});

// Teacher views their own slots
router.get('/me', auth('teacher'), async (req, res) => {
  const slots = await Availability.find({ teacher: req.user.id }).sort({ start: 1 });
  res.json(slots);
});

// Student views a teacher's availability
router.get('/teacher/:teacherId', auth('student'), async (req, res) => {
  const slots = await Availability.find({ teacher: req.params.teacherId }).sort({ start: 1 });
  res.json(slots);
});

module.exports = router;
