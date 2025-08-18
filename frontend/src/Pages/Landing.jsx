import React, { useState, useEffect } from 'react';
import { BookOpen, Users, Award, ArrowRight, Star, Play, Check, Menu, X, User, GraduationCap, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './Landing.css'; // Assuming you have a CSS file for styles

const Landing = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('student');
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const navigate = useNavigate();

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Computer Science Student",
      content: "The personalized approach helped me master complex algorithms. My grades improved dramatically!",
      rating: 5,
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b2a86b04?w=64&h=64&fit=crop&crop=face"
    },
    {
      name: "Michael Chen",
      role: "High School Student",
      content: "Amazing teachers who make learning fun and engaging. I finally understand calculus!",
      rating: 5,
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&crop=face"
    },
    {
      name: "Emma Rodriguez",
      role: "College Student",
      content: "Flexible scheduling and expert tutors. This platform changed my academic journey completely.",
      rating: 5,
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=64&h=64&fit=crop&crop=face"
    }
  ];

  const features = [
    {
      icon: <BookOpen className="feature-icon" />,
      title: "Expert Tutors",
      description: "Learn from certified professionals with years of teaching experience"
    },
    {
      icon: <Users className="feature-icon" />,
      title: "Small Class Sizes",
      description: "Personalized attention with maximum 5 students per session"
    },
    {
      icon: <Award className="feature-icon" />,
      title: "Proven Results",
      description: "95% of students improve their grades within 3 months"
    }
  ];

  const roleFeatures = {
    student: [
      "Access to expert tutors",
      "Flexible scheduling",
      "Progress tracking",
      "Interactive learning materials",
      "24/7 support"
    ],
    teacher: [
      "Create and manage courses",
      "Student progress analytics",
      "Flexible teaching schedule",
      "Secure payment system",
      "Professional development"
    ],
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    setIsMenuOpen(false);
  };

  return (
    <div className="app-container">
     {/* Navigation */}
      <nav className="nav">
        <div className="container nav-container">
          <div className="logo">
            <div className="logo-icon">
              <BookOpen />
            </div>
            <span className="logo-text">EduConnect</span>
          </div>
          
          <div className="nav-links">
            <button onClick={() => scrollToSection('features')} className="nav-link">
              Features
            </button>
            <button onClick={() => scrollToSection('how-it-works')} className="nav-link">
              How It Works
            </button>
            <button onClick={() => scrollToSection('testimonials')} className="nav-link">
              Reviews
            </button>
            <button
              className="nav-link font-medium"
              onClick={() => {
                navigate('/ver');
              }}
            >
              Login
            </button>
            <button
              className="nav-button"
              onClick={() => {
                navigate('/ver', { replace: true });
              }}
            >
              Sign Up
            </button>
          </div>

          <button 
            className="mobile-menu-button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile/Tablet menu */}
        <div className={`mobile-menu ${isMenuOpen ? 'open' : ''}`}>
          <div className="mobile-menu-content">
            <button onClick={() => scrollToSection('features')} className="mobile-menu-link">
              Features
            </button>
            <button onClick={() => scrollToSection('how-it-works')} className="mobile-menu-link">
              How It Works
            </button>
            <button onClick={() => scrollToSection('testimonials')} className="mobile-menu-link">
              Reviews
            </button>
            <hr className="my-2 border-gray-200" />
            <button
              className="mobile-menu-link font-medium"
              onClick={() => {
                navigate('/ver');
              }}
            >
              Login
            </button>
            <button
              className="mobile-menu-link bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg mt-2"
              onClick={() => {
                navigate('/ver');
              }}
            >
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section with Background Image */}
      <section className="section hero">
        <div className="hero-background"></div>
        <div className="container hero-content">
          <div className="text-center mb-16">
            <h1 className="hero-title">
              Learn Without
              <br />
              <span className="relative">
                Limits
              </span>
            </h1>
            <p className="hero-subtitle">
              Connect with world-class tutors, master any subject, and achieve your academic goals with our innovative learning platform.
            </p>
            <div className="hero-buttons">
              <button
                className="primary-button"
                onClick={() => {
                  navigate('/ver');
                }}
              >
                Start Learning Today
                <ArrowRight />
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">10,000+</div>
              <div className="stat-text">Active Students</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">500+</div>
              <div className="stat-text">Expert Tutors</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">95%</div>
              <div className="stat-text">Success Rate</div>
            </div>
          </div>
        </div>
      </section>


      {/* Features Section */}
      <section id="features" className="section features">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="section-title">
              Why Choose EduConnect?
            </h2>
            <p className="section-subtitle">
              Experience the future of education with our cutting-edge platform designed for every learner.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon-container">
                  {feature.icon}
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role-based Features */}
      <section className="section role-section">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="section-title">
              Built for Everyone
            </h2>
            <p className="section-subtitle">
              Whether you're a student or teacher, we have the perfect solution for you.
            </p>
          </div>

          <div className="flex justify-center mb-8">
            <div className="role-tabs">
              {['student', 'teacher'].map((role) => (
                <button
                  key={role}
                  onClick={() => setActiveTab(role)}
                  className={`role-tab ${activeTab === role ? 'active' : ''}`}
                >
                  {role === 'student' && <User className="w-4 h-4" />}
                  {role === 'teacher' && <GraduationCap className="w-4 h-4" />}
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="role-content">
            <h3 className="role-content-title">
              {activeTab === 'student' && 'For Students'}
              {activeTab === 'teacher' && 'For Teachers'}
            </h3>
            <div className="features-list">
              {roleFeatures[activeTab].map((feature, index) => (
                <div key={index} className="feature-item">
                  <Check className="w-5 h-5" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="section">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="section-title">
              How It Works
            </h2>
            <p className="section-subtitle">
              Get started in three simple steps and begin your learning journey today.
            </p>
          </div>

          <div className="steps-container">
            {[
              { step: "01", title: "Sign Up", description: "Create your account and choose your role - student, teacher." },
              { step: "02", title: "Find Your Match", description: "Browse courses or connect with tutors that match your learning goals." },
              { step: "03", title: "Start Learning", description: "Begin your personalized learning journey with expert guidance." }
            ].map((item, index) => (
              <div key={index} className="step">
                <div className="step-number">
                  {item.step}
                </div>
                <h3 className="step-title">{item.title}</h3>
                <p className="step-description">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="section role-section">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="section-title">
              What Our Students Say
            </h2>
            <p className="section-subtitle">
              Real stories from real students who transformed their learning experience.
            </p>
          </div>

          <div className="testimonial-card">
            <div className="text-center">
              <img 
                src={testimonials[currentTestimonial].avatar} 
                alt={testimonials[currentTestimonial].name}
                className="testimonial-avatar"
              />
              <div className="rating">
                {[...Array(testimonials[currentTestimonial].rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5" />
                ))}
              </div>
              <p className="testimonial-content">
                "{testimonials[currentTestimonial].content}"
              </p>
              <h4 className="testimonial-name">
                {testimonials[currentTestimonial].name}
              </h4>
              <p className="testimonial-role">{testimonials[currentTestimonial].role}</p>
            </div>
          </div>

          <div className="testimonial-dots">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentTestimonial(index)}
                className={`dot ${index === currentTestimonial ? 'active' : ''}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section cta-section">
        <div className="container">
          <div className="text-center">
            <h2 className="cta-title">
              Ready to Transform Your Learning?
            </h2>
            <p className="cta-text">
              Join thousands of students and teachers who are already experiencing the future of education.
            </p>
            <div className="cta-buttons">
              <button
                className="cta-primary"
                onClick={() => {
                  navigate('/ver');
                }}
              >
                Start Learning Now!
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-logo">
                <div className="footer-logo-icon">
                  <BookOpen />
                </div>
                <span className="footer-logo-text">EduConnect</span>
              </div>
              <p className="footer-description">
                Empowering learners worldwide with innovative education technology.
              </p>
            </div>
            <div>
              <h4 className="footer-title">Platform</h4>
              <div className="footer-links">
                <a href="#" className="footer-link">For Students</a>
                <a href="#" className="footer-link">For Teachers</a>
              </div>
            </div>
            <div>
              <h4 className="footer-title">Support</h4>
              <div className="footer-links">
                <a href="#" className="footer-link">Help Center</a>
                <a href="#" className="footer-link">Contact Us</a>
                <a href="#" className="footer-link">Privacy Policy</a>
              </div>
            </div>
            <div>
              <h4 className="footer-title">Company</h4>
              <div className="footer-links">
                <a href="#" className="footer-link">About Us</a>
                <a href="#" className="footer-link">Careers</a>
                <a href="#" className="footer-link">Blog</a>
              </div>
            </div>
          </div>
          <div className="footer-divider">
            <p>&copy; 2025 EduConnect. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;