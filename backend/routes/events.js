const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Dummy events for demonstration
const demoEvents = [
  {
    id: '1',
    title: 'Math Live Session',
    type: 'live',
    date: '2024-06-12',
    time: '14:00',
    duration: '1h'
  },
  {
    id: '2',
    title: 'Assignment Due',
    type: 'assignment',
    date: '2024-06-15',
    time: '23:59',
    duration: '-'
  }
];

// GET /api/events - List upcoming events (replace with real DB logic)
router.get('/', auth(), async (req, res) => {
  res.json(demoEvents);
});

module.exports = router;
