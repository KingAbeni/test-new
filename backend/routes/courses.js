const express = require('express');
const Course = require('../models/Course');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const upload = multer({ dest: path.join(__dirname, '../uploads/') });
const stripe = require('stripe')('sk_test_51RirIIQLAzloNWZ662vRwcP9DwIbeGOQZmGBPsWNEE9gxSQqUitXFQ6EDBfo9AKnHYLgdvK7s7oI1IubIT3YCCK400n1rRhiiT'); // Replace with your Stripe secret key
const Payment = require('../models/Payment'); // Add this at the top with other requires
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const crypto = require('crypto');
/*const fetch = require('node-fetch'); // Make sure node-fetch@2 is installed*/

const router = express.Router();
const allowedTags = ['business', 'computer', 'math', 'science', 'language'];

router.post('/', auth('teacher'), async (req, res) => {
  const { name, description, startDate, tags, isFree, price } = req.body;

  // Validate required fields
  if (
    !name ||
    !description ||
    !startDate ||
    !Array.isArray(tags) ||
    tags.length === 0 ||
    typeof isFree !== 'boolean' ||
    (isFree === false && (typeof price !== 'number' || price <= 0))
  ) {
    return res.status(400).json({
      error: 'All fields are required: name, description, startDate, tags (array), isFree (boolean), and price (if not free)'
    });
  }

  if (!tags.every(tag => allowedTags.includes(tag))) {
    return res.status(400).json({ error: 'Invalid tags' });
  }

  const course = new Course({
    name,
    description,
    startDate,
    tags,
    instructor: req.user.id,
    isFree,
    price: isFree ? 0 : price
  });

  await course.save();
  res.status(201).json(course);
});

router.put('/:id', auth('teacher'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }

  // Validate price/isFree logic
  if ('isFree' in req.body && req.body.isFree === false) {
    if (typeof req.body.price !== 'number' || req.body.price <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number for paid courses' });
    }
  }
  if ('isFree' in req.body && req.body.isFree === true) {
    req.body.price = 0;
  }

  Object.assign(course, req.body);
  await course.save();
  res.json(course);
});

router.patch('/:id/archive', auth('teacher'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id)
    return res.sendStatus(403);

  course.status = course.status === 'active' ? 'archived' : 'active';
  await course.save();
  res.json({ status: course.status });
});

router.post('/:id/enroll', auth('student'), async (req, res) => {
  const course = await Course.findById(req.params.id).populate('instructor');
  if (!course || course.status !== 'active') {
    return res.status(400).json({ error: 'Course not available' });
  }

  if (course.enrolledStudents.includes(req.user.id)) {
    return res.json({ message: 'Already enrolled' });
  }

  if (course.isFree) {
    course.enrolledStudents.push(req.user.id);
    await course.save();
    return res.json({ message: 'Enrolled (free course)' });
  } else {
    // Paid course: create Stripe PaymentIntent and return client secret
    const amount = Math.round(course.price * 100);
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount,
        currency: 'usd',
        metadata: {
          courseId: course._id.toString(),
          studentId: req.user.id,
          teacherId: course.instructor._id.toString()
        }
      });
      return res.json({
        message: 'Payment required. Complete payment to enroll.',
        clientSecret: paymentIntent.client_secret,
        courseId: course._id,
        amount: course.price
      });
    } catch (err) {
      return res.status(500).json({ error: 'Payment initialization failed', details: err.message });
    }
  }
});

// Add a webhook endpoint to handle successful payment and enroll student after payment confirmation
router.post('/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const endpointSecret = 'whsec_your_webhook_secret'; // Set your Stripe webhook secret
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const { courseId, studentId } = paymentIntent.metadata;
    if (courseId && studentId) {
      const course = await Course.findById(courseId);
      if (course && !course.enrolledStudents.includes(studentId)) {
        course.enrolledStudents.push(studentId);
        await course.save();
      }
      // Store payment record
      await Payment.create({
        student: studentId,
        course: courseId,
        amount: paymentIntent.amount / 100,
        status: 'completed',
        paymentDate: new Date()
      });
    }
  }
  res.json({ received: true });
});

router.post('/:id/unenroll', auth('student'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  course.enrolledStudents = course.enrolledStudents.filter(
    id => id.toString() !== req.user.id
  );
  await course.save();
  res.json({ message: 'Unenrolled' });
});

router.post('/:id/review', auth('student'), async (req, res) => {
  const { rating, comment } = req.body;
  const course = await Course.findById(req.params.id);

  if (!course.enrolledStudents.includes(req.user.id)) {
    return res.status(403).json({ error: 'You must be enrolled' });
  }

  course.reviews.push({ student: req.user.id, rating, comment });
  await course.save();
  res.json({ message: 'Review posted' });
});

// Get course profile (role-based view)
router.get('/:id/profile', auth(), async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('instructor')
    .populate('enrolledStudents');
  if (!course) return res.status(404).json({ error: 'Course not found' });

  const user = req.user;
  let data = course.toObject();

  if (user.role === 'teacher' && course.instructor._id.toString() === user.id) {
    // Teacher (owner) sees everything
    return res.json(data);
  } else if (user.role === 'student') {
    // Student view: hide enrolledStudents
    delete data.enrolledStudents;
    return res.json(data);
  } else {
    delete data.enrolledStudents;
    return res.json(data);
  }
});

// Teacher can delete their own course
router.delete('/:id', auth('teacher'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  await course.deleteOne();
  res.json({ message: 'Course deleted' });
});

// Teacher removes a student from their course
router.delete('/:courseId/students/:studentId', auth('teacher'), async (req, res) => {
  const { courseId, studentId } = req.params;
  const course = await Course.findById(courseId);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  course.enrolledStudents = course.enrolledStudents.filter(
    id => id.toString() !== studentId
  );
  await course.save();
  res.json({ message: 'Student removed from course' });
});

// List courses with pagination/filtering (for students/teachers)
router.get('/', auth(), async (req, res) => {
  const { page = 1, limit = 10, name, status, tag } = req.query;
  const filter = {};
  if (name) filter.name = new RegExp(name, 'i');
  if (status) filter.status = status;
  if (tag) filter.tags = tag;
  const courses = await Course.find(filter)
    .populate('instructor')
    .populate('enrolledStudents')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  // Map name -> title for frontend compatibility
  res.json(courses.map(c => ({
    ...c.toObject(),
    title: c.name,
    instructor: c.instructor,
    enrolledStudents: c.enrolledStudents
  })));
});

// Upload course picture (teacher only)
router.post('/:id/picture', auth('teacher'), upload.single('image'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  let coursePicture;
  if (req.file) {
    coursePicture = `/uploads/${req.file.filename}`;
  } else if (req.body.url) {
    coursePicture = req.body.url;
  } else {
    return res.status(400).json({ error: 'Image file or URL required' });
  }
  course.picture = coursePicture;
  await course.save();
  res.json({ message: 'Course picture updated', picture: course.picture });
});

// Delete course picture (teacher only)
router.delete('/:id/picture', auth('teacher'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  course.picture = null;
  await course.save();
  res.json({ message: 'Course picture deleted', picture: course.picture });
});

// Upload course material (teacher only)
router.post('/:id/materials', auth('teacher'), upload.single('file'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  if (!req.file) return res.status(400).json({ error: 'File required' });
  course.materials.push({
    filename: req.file.filename,
    originalname: req.file.originalname,
    path: `/uploads/${req.file.filename}`,
    mimetype: req.file.mimetype
  });
  await course.save();
  res.json({ message: 'Material uploaded', material: course.materials[course.materials.length - 1] });
});

// List course materials (teacher or enrolled student)
router.get('/:id/materials', auth(), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const isTeacher = req.user.role === 'teacher' && course.instructor.toString() === req.user.id;
  const isStudent = req.user.role === 'student' && course.enrolledStudents.map(id => id.toString()).includes(req.user.id);
  if (!isTeacher && !isStudent) return res.sendStatus(403);
  res.json(course.materials || []);
});

// Download a material file (teacher or enrolled student)
router.get('/:id/materials/:materialIdx/download', auth(), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const isTeacher = req.user.role === 'teacher' && course.instructor.toString() === req.user.id;
  const isStudent = req.user.role === 'student' && course.enrolledStudents.map(id => id.toString()).includes(req.user.id);
  if (!isTeacher && !isStudent) return res.sendStatus(403);
  const idx = parseInt(req.params.materialIdx, 10);
  if (!course.materials || !course.materials[idx]) return res.status(404).json({ error: 'Material not found' });
  const file = course.materials[idx];
  res.download(path.join(__dirname, '..', 'uploads', file.filename), file.originalname);
});

// Teacher sets/updates live session link
router.post('/:id/live-session', auth('teacher'), async (req, res) => {
  const { url } = req.body;
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  if (!url) return res.status(400).json({ error: 'Live session URL required' });
  course.liveSession = { url, startedAt: new Date() };
  await course.save();
  res.json({ message: 'Live session started', liveSession: course.liveSession });
});

// Teacher ends live session
router.delete('/:id/live-session', auth('teacher'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  course.liveSession = undefined;
  await course.save();
  res.json({ message: 'Live session ended' });
});

// Student or teacher gets current live session info
router.get('/:id/live-session', auth(), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const isTeacher = req.user.role === 'teacher' && course.instructor.toString() === req.user.id;
  const isStudent = req.user.role === 'student' && course.enrolledStudents.map(id => id.toString()).includes(req.user.id);
  if (!isTeacher && !isStudent) return res.sendStatus(403);
  res.json({ liveSession: course.liveSession });
});

// Search teachers by name (accessible to admin, student, and teacher)
router.get('/search/teachers', auth(['admin', 'student', 'teacher']), async (req, res) => {
  const { name = '', page = 1, limit = 10 } = req.query;
  const filter = name ? { name: new RegExp(name, 'i') } : {};
  const teachers = await Teacher.find(filter, '-password')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(teachers);
});

// Search students by name (accessible to admin, student, and teacher)
router.get('/search/students', auth(['admin', 'student', 'teacher']), async (req, res) => {
  const { name = '', page = 1, limit = 10 } = req.query;
  const filter = name ? { name: new RegExp(name, 'i') } : {};
  const students = await Student.find(filter, '-password')
    .skip((page - 1) * limit)
    .limit(Number(limit));
  res.json(students);
});

// Get courses created by the logged-in teacher
router.get('/teacher', auth('teacher'), async (req, res) => {
  const courses = await Course.find({ instructor: req.user.id })
    .populate('instructor')
    .populate('enrolledStudents');
  res.json(courses);
});

// Get courses the logged-in student is enrolled in
router.get('/student', auth('student'), async (req, res) => {
  const courses = await Course.find({ enrolledStudents: req.user.id })
    .populate('instructor')
    .populate('enrolledStudents');
  res.json(courses);
});

// Add BigBlueButton integration endpoints (demo, not secure, for real use move logic to backend and secure it)
const BBB_BASE_URL = 'https://demo.bigbluebutton.org/bigbluebutton/api/'; // Use the online BBB server API URL
const BBB_SECRET = '8cd8ef52e8e101574e400365b55e11a6'; // Use the online BBB server secret

// Helper to create BBB checksum
function bbbChecksum(query, action) {
  return crypto.createHash('sha1').update(action + query + BBB_SECRET).digest('hex');
}

// Generate BBB meeting create/join URLs (for demo only)
router.post('/:id/bbb/create', auth('teacher'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  const meetingID = `course-${course._id}`;
  const name = encodeURIComponent(course.name);
  const attendeePW = 'ap';
  const moderatorPW = 'mp';
  const createQuery = `name=${name}&meetingID=${meetingID}&attendeePW=${attendeePW}&moderatorPW=${moderatorPW}`;
  const checksum = bbbChecksum(createQuery, 'create');
  const url = `${BBB_BASE_URL}create?${createQuery}&checksum=${checksum}`;
  // In production, you should call this URL server-side to actually create the meeting
  res.json({ url });
});

router.get('/:id/bbb/join', auth(), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const meetingID = `course-${course._id}`;
  const fullName = encodeURIComponent(req.user.name || req.user.email || 'User');
  let password = 'ap';
  if (req.user.role === 'teacher' && course.instructor.toString() === req.user.id) {
    password = 'mp';
  }
  const joinQuery = `fullName=${fullName}&meetingID=${meetingID}&password=${password}`;
  const checksum = bbbChecksum(joinQuery, 'join');
  const url = `${BBB_BASE_URL}join?${joinQuery}&checksum=${checksum}`;
  res.json({ url });
});

// Create and store a valid BigBlueButton meeting link in liveSession
router.post('/:id/bbb/meeting', auth('teacher'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || course.instructor.toString() !== req.user.id) {
    return res.sendStatus(403);
  }
  const meetingID = `course-${course._id}`;
  const name = encodeURIComponent(course.name);
  const attendeePW = 'ap';
  const moderatorPW = 'mp';
  const createQuery = `name=${name}&meetingID=${meetingID}&attendeePW=${attendeePW}&moderatorPW=${moderatorPW}`;
  const checksum = bbbChecksum(createQuery, 'create');
  const createUrl = `${BBB_BASE_URL}create?${createQuery}&checksum=${checksum}`;

  try {
    const bbbRes = await fetch(createUrl);
    const xml = await bbbRes.text();
    if (!bbbRes.ok || xml.includes('<returncode>FAILED</returncode>')) {
      // Log the XML response for debugging
      console.error('BBB create meeting failed:', xml);
      return res.status(500).json({ error: 'Failed to create BBB meeting', details: xml });
    }
    const joinModeratorQuery = `fullName=${encodeURIComponent(req.user.name || req.user.email || 'Moderator')}&meetingID=${meetingID}&password=${moderatorPW}`;
    const joinModeratorChecksum = bbbChecksum(joinModeratorQuery, 'join');
    const joinModeratorUrl = `${BBB_BASE_URL}join?${joinModeratorQuery}&checksum=${joinModeratorChecksum}`;
    course.liveSession = {
      url: joinModeratorUrl,
      startedAt: new Date()
    };
    await course.save();
    res.json({
      meetingID,
      joinModeratorUrl,
      rawXml: xml
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create BBB meeting', details: err.message });
  }
});

// List BBB recordings for a course (teacher or enrolled student)
router.get('/:id/bbb/recordings', auth(), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const isTeacher = req.user.role === 'teacher' && course.instructor.toString() === req.user.id;
  const isStudent = req.user.role === 'student' && course.enrolledStudents.map(id => id.toString()).includes(req.user.id);
  if (!isTeacher && !isStudent) return res.sendStatus(403);

  const meetingID = `course-${course._id}`;
  const recordingsUrl = `${BBB_BASE_URL}getRecordings?meetingID=${meetingID}&checksum=${bbbChecksum(`meetingID=${meetingID}`, 'getRecordings')}`;
  try {
    const bbbRes = await fetch(recordingsUrl);
    const xml = await bbbRes.text();
    // Simple XML parsing to extract recording URLs (for demo, use a real XML parser in production)
    const recordings = [];
    const regex = /<recording>[\s\S]*?<\/recording>/g;
    const urlRegex = /<playback>[\s\S]*?<url>(.*?)<\/url>[\s\S]*?<\/playback>/;
    const idRegex = /<recordID>(.*?)<\/recordID>/;
    let match;
    while ((match = regex.exec(xml)) !== null) {
      const recXml = match[0];
      const urlMatch = urlRegex.exec(recXml);
      const idMatch = idRegex.exec(recXml);
      if (urlMatch && idMatch) {
        recordings.push({ recordID: idMatch[1], url: urlMatch[1] });
      }
    }
    res.json({ recordings, rawXml: xml });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch BBB recordings', details: err.message });
  }
});

module.exports = router;
// This code defines the routes for managing courses in an educational platform.