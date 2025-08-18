const Payment = require('../models/Payment');
const Course = require('../models/Course');
const stripe = require('stripe')('sk_test_51RirIIQLAzloNWZ662vRwcP9DwIbeGOQZmGBPsWNEE9gxSQqUitXFQ6EDBfo9AKnHYLgdvK7s7oI1IubIT3YCCK400n1rRhiiT'); // Replace with your Stripe secret key

exports.createStripePayment = async (req, res) => {
  try {
    const { student, course, amount, paymentMethodId } = req.body;

    // Fetch course to check if it's free
    const courseDoc = await Course.findById(course);
    if (!courseDoc) {
      return res.status(404).json({ success: false, error: 'Course not found' });
    }

    if (courseDoc.isFree) {
      // Free course, no payment required
      return res.status(200).json({ success: true, message: 'Course is free, no payment required.' });
    }

    // Not free, require payment
    if (!paymentMethodId) {
      return res.status(400).json({ success: false, error: 'Payment method required' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(courseDoc.price * 100), // Always use course price
      currency: 'usd',
      payment_method: paymentMethodId,
      confirm: true,
      automatic_payment_methods: { enabled: true, allow_redirects: 'never' }
    });

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ success: false, error: 'Payment failed' });
    }

    // Save payment record
    const payment = new Payment({
      student,
      course,
      amount: courseDoc.price,
      status: 'completed',
    });
    await payment.save();

    // Enroll student in the course if not already enrolled
    if (!courseDoc.enrolledStudents.includes(student)) {
      courseDoc.enrolledStudents.push(student);
      await courseDoc.save();
    }

    return res.status(200).json({ success: true, payment, stripeStatus: paymentIntent.status });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
