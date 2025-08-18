import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, User, Mail, Lock, BookOpen, GraduationCap, ArrowRight } from 'lucide-react';
import './Auth.css';
import { useNavigate, useLocation } from 'react-router-dom';

const Ver = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    surname: '',
    aboutMe: '',
    currentPassword: ''
  });

  const [resetPasswordForm, setResetPasswordForm] = useState({ token: '', newPassword: '' });

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Redirect to dashboard if already logged in
   /* if (localStorage.getItem('authToken')) {
      navigate('/dashboard', { replace: true });
    }*/
    // Remove any ?mode=login or ?mode=signup from URL
    if (location.pathname === '/auth' && location.search) {
      navigate('/auth', { replace: true });
    }
    const storedRole = 'student';
    if (storedRole === 'student' || storedRole === 'teacher') setRole(storedRole);
  }, [navigate, location]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (error) setError('');
  };

  const validateForm = () => {
    if (!formData.email || !formData.password) {
      setError('Email and password are required');
      return false;
    }

    if (!isLogin) {
      if (!formData.name || !formData.surname) {
        setError('Name and surname are required');
        return false;
      }
      if (role === 'teacher' && !formData.aboutMe) {
        setError('About me field is required for teachers');
        return false;
      }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return false;
    }

    if (!isLogin) {
      if (formData.password.length < 7) {
        setError('Password must be at least 7 characters long');
        return false;
      }
      if (!/[A-Z]/.test(formData.password)) {
        setError('Password must contain at least one uppercase letter');
        return false;
      }
      if (!/[^A-Za-z0-9]/.test(formData.password)) {
        setError('Password must contain at least one special character');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      let url, payload, method;
      if (isLogin) {
        url = `/auth/login/${role}`;
        payload = {
          email: formData.email,
          password: formData.password
        };
        method = 'POST';
      } else {
        url = `/auth/signup/${role}`;
        payload = {
          email: formData.email,
          password: formData.password,
          name: formData.name,
          surname: formData.surname,
          ...(role === 'teacher' ? { aboutMe: formData.aboutMe } : {})
        };
        method = 'POST';
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong');
        setLoading(false);
        return;
      }

      if (isLogin) {
        setSuccess('Login successful! Redirecting...');
        localStorage.setItem('authToken', data.token);
        // Store user role and name in localStorage
        if (data.user) {
          localStorage.setItem('userRole', data.user.role || role);
          localStorage.setItem('userName', `${data.user.name || ''} ${data.user.surname || ''}`.trim());
        } else {
          localStorage.setItem('userRole', role);
        }
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 1500);
      } else {
        setSuccess('Registration successful! Please login to continue.');
        setTimeout(() => {
          setIsLogin(true);
          setFormData({
            email: formData.email,
            password: '',
            name: '',
            surname: '',
            aboutMe: '',
            currentPassword: ''
          });
        }, 2000);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!formData.email) {
      setError('Please enter your email address');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/auth/forgot-password/${role}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send reset instructions');
        setLoading(false);
        return;
      }
      setSuccess('Password reset instructions sent to your email!');
      setShowResetForm(true);
    } catch (err) {
      setError('Failed to send reset instructions');
    } finally {
      setLoading(false);
    }
  };

  const handleResetFormChange = e => {
    const { name, value } = e.target;
    setResetPasswordForm(f => ({ ...f, [name]: value }));
    if (error) setError('');
  };

  const handleResetPassword = async () => {
    if (!resetPasswordForm.token || !resetPasswordForm.newPassword) {
      setError('Token and new password are required');
      return;
    }
    if (
      resetPasswordForm.newPassword.length < 7 ||
      !/[A-Z]/.test(resetPasswordForm.newPassword) ||
      !/[^A-Za-z0-9]/.test(resetPasswordForm.newPassword)
    ) {
      setError('Password must be at least 7 chars, 1 uppercase, 1 special character');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/auth/reset-password/${role}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetPasswordForm.token, newPassword: resetPasswordForm.newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to reset password');
        setLoading(false);
        return;
      }
      setSuccess('Password reset successful! You can now sign in.');
      setTimeout(() => {
        setShowForgotPassword(false);
        setShowResetForm(false);
        setIsLogin(true);
        setFormData({
          email: '',
          password: '',
          name: '',
          surname: '',
          aboutMe: '',
          currentPassword: ''
        });
        setResetPasswordForm({ token: '', newPassword: '' });
      }, 2000);
    } catch (err) {
      setError('Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      if (showForgotPassword) {
        handleForgotPassword();
      } else {
        handleSubmit(e);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      name: '',
      surname: '',
      aboutMe: '',
      currentPassword: ''
    });
    setError('');
    setSuccess('');
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setShowForgotPassword(false);
    resetForm();
    // Do NOT update the URL
  };

  const toggleForgotPassword = () => {
    setShowForgotPassword(!showForgotPassword);
    setError('');
    setSuccess('');
  };

  return (
    <div className="auth-container">
      <div className="auth-content">
        {/* Left Side - Role Image */}
        {/*<div className="auth-illustration">
          <div className="illustration-container">
            <div className="illustration-bg-1"></div>
            <div className="illustration-bg-2"></div>
            
            <div className="illustration-main">
              {role === 'student' ? (
                <div className="illustration-student">
                  <div className="illustration-student-bg">
                    <div className="student-pattern"></div>
                    
                    <div className="student-figure">
                      {/*<div className="student-icon">
                        <GraduationCap className="w-16 h-16 text-blue-600" />
                      </div>
                      <div className="student-text">
                        <h3>Student Portal</h3>
                        <p>Learn, grow, and excel</p>
                      </div>*/}
                    {/*</div>
                    
                    <div className="student-element-1">
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <div className="student-element-2">📚</div>
                    <div className="student-element-3">⭐</div>
                  </div>
                  
                  <div className="illustration-content">
                    <h4>Join thousands of students</h4>
                    <p>Access courses, track progress, and achieve your learning goals</p>
                  </div>
                </div>
              ) : (
                <div className="illustration-teacher">
                  <div className="illustration-teacher-bg">
                    <div className="teacher-pattern"></div>
                    
                    <div className="teacher-figure">
                      {/*<div className="teacher-icon">
                        <User className="w-16 h-16 text-purple-600" />
                      </div>
                      <div className="teacher-text">
                        <h3>Teacher Portal</h3>
                        <p>Inspire, educate, and mentor</p>
                      </div>
                    </div>
                    
                    <div className="teacher-element-1">📖</div>
                    <div className="teacher-element-2">🎓</div>
                    <div className="teacher-element-3">💡</div>
                    <div className="teacher-element-4">✏️</div>
                  </div>
                  
                  <div className="illustration-content">
                    <h4>Empower your teaching</h4>
                    <p>Create courses, manage students, and make a lasting impact</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="auth-form-wrapper">
          {/* Header */}
          <div className="auth-header">
            <div className="auth-logo">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <h1 className="auth-title">
              {showForgotPassword ? 'Reset Password' : isLogin ? 'Welcome Back' : 'Join Us'}
            </h1>
            <p className="auth-subtitle">
              {showForgotPassword 
                ? 'Enter your email to receive reset instructions' 
                : isLogin 
                  ? 'Sign in to your account' 
                  : 'Create your account to get started'
              }
            </p>
          </div>

          {/* Role Selection */}
          {!showForgotPassword && (
            <div className="auth-role-selector">
              <div className="role-selector">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`role-button ${role === 'student' ? 'active-student' : 'inactive'}`}
                >
                  <GraduationCap className="w-4 h-4" />
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`role-button ${role === 'teacher' ? 'active-teacher' : 'inactive'}`}
                >
                  <User className="w-4 h-4" />
                  Teacher
                </button>
              </div>
            </div>
          )}

          {/* Form */}
          <div className="auth-form">
            {/* Messages */}
            {error && (
              <div className="message-error">
                <p>{error}</p>
              </div>
            )}
            
            {success && (
              <div className="message-success">
                <p>{success}</p>
              </div>
            )}

            <div className="space-y-4">
              {/* Name and Surname (Signup only) */}
              {!isLogin && !showForgotPassword && (
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="John"
                      required={!isLogin}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      name="surname"
                      value={formData.surname}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="Doe"
                      required={!isLogin}
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div className="form-group">
                <label className="form-label">Email</label>
                <div className="input-wrapper">
                  <Mail className="input-icon" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    className="form-input"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              {!showForgotPassword && (
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      onKeyPress={handleKeyPress}
                      className="form-input"
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="password-toggle"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {!isLogin && (
                    <p className="password-hint">
                      Min 7 chars, 1 uppercase, 1 special character
                    </p>
                  )}
                </div>
              )}

              {/* About Me (Teacher signup only) */}
              {!isLogin && !showForgotPassword && role === 'teacher' && (
                <div className="form-group">
                  <label className="form-label">About Me</label>
                  <textarea
                    name="aboutMe"
                    value={formData.aboutMe}
                    onChange={handleInputChange}
                    className="form-textarea"
                    rows="3"
                    placeholder="Tell us about yourself and your teaching experience..."
                    required
                  />
                </div>
              )}

              {/* Forgot Password Form */}
              {showForgotPassword && showResetForm && (
                <div className="form-group">
                  <label className="form-label">Reset Token</label>
                  <input
                    type="text"
                    name="token"
                    value={resetPasswordForm.token}
                    onChange={handleResetFormChange}
                    className="form-input"
                    placeholder="Enter the token sent to your email"
                    required
                  />
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    name="newPassword"
                    value={resetPasswordForm.newPassword}
                    onChange={handleResetFormChange}
                    className="form-input"
                    placeholder="Enter your new password"
                    required
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResetPassword}
                    className={`submit-button ${loading ? 'submit-button-disabled' : ''}`}
                    style={{ marginTop: 12 }}
                  >
                    {loading ? <div className="spinner"></div> : 'Reset Password'}
                  </button>
                </div>
              )}

              {/* Submit Button */}
              {showForgotPassword && !showResetForm ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleForgotPassword}
                  className={`submit-button ${loading ? 'submit-button-disabled' : ''}`}
                >
                  {loading ? (
                    <div className="spinner"></div>
                  ) : (
                    <>Send Reset Instructions <ArrowRight className="w-5 h-5" /></>
                  )}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  onClick={handleSubmit}
                  className={`submit-button ${loading ? 'submit-button-disabled' : role === 'student' ? 'submit-button-student' : 'submit-button-teacher'}`}
                >
                  {loading ? (
                    <div className="spinner"></div>
                  ) : (
                    <>
                      {isLogin ? 'Sign In' : 'Create Account'}
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Forgot Password Link */}
            {isLogin && !showForgotPassword && (
              <div className="auth-link">
                <button
                  type="button"
                  onClick={toggleForgotPassword}
                >
                  Forgot your password?
                </button>
              </div>
            )}

            {/* Toggle Mode */}
            <div className="auth-toggle">
              {showForgotPassword ? (
                <button
                  type="button"
                  onClick={toggleForgotPassword}
                  className="back-link"
                >
                  ← Back to Sign In
                </button>
              ) : (
                <>
                  {isLogin ? "Don't have an account?" : "Already have an account?"}
                  <button
                    type="button"
                    onClick={toggleMode}
                  >
                    {isLogin ? 'Sign up' : 'Sign in'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Ver;