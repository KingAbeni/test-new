import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
// Add Stripe imports
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

// Replace with your actual Stripe publishable key from your Stripe dashboard
const stripePromise = loadStripe('pk_test_51RirIIQLAzloNWZ6nLYtlmuQQbG0ERVIIb7BBWhhuv1wwUHH1y4ZX25PJwQr5TFekhy4O3kO48nwrm0RTxx72ra4003ZSQTtg2'); 

// Payment Modal Component
function PaymentModal({ course, onClose, onSuccess, token, user }) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handlePayment = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');
    setSuccess('');
    try {
      // 1. Create PaymentMethod from card
      const cardElement = elements.getElement(CardElement);
      const pmResult = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });
      if (pmResult.error) {
        setError(pmResult.error.message);
        setProcessing(false);
        return;
      }
      // 2. Call backend to process payment
      const res = await fetch('/api/payments/stripe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          student: user._id,
          course: course._id,
          amount: course.price,
          paymentMethodId: pmResult.paymentMethod.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to process payment');
        setProcessing(false);
        return;
      }
      setSuccess('Payment successful! You are now enrolled.');
      onSuccess();
      setTimeout(onClose, 1500);
    } catch (err) {
      setError('Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>Pay for {course.name}</h2>
        <p>Amount: <strong>${course.price}</strong></p>
        <form onSubmit={handlePayment}>
          <div style={{ margin: '16px 0' }}>
            <CardElement />
          </div>
          {error && <div className="form-error">{error}</div>}
          {success && <div className="success-message">{success}</div>}
          <div className="modal-actions">
            <button type="submit" className="create-course-btn" disabled={processing || !stripe}>
              {processing ? 'Processing...' : 'Pay & Enroll'}
            </button>
            <button type="button" className="cancel-btn" onClick={onClose} disabled={processing}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [courseForm, setCourseForm] = useState({
    name: '',
    description: '',
    startDate: '',
    tags: [],
    isFree: true,
    price: 0,
  });
  const [formError, setFormError] = useState('');
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchTab, setSearchTab] = useState('courses'); // 'courses' or 'teachers'
  const [teachers, setTeachers] = useState([]);
  const [payCourse, setPayCourse] = useState(null);
  const [teacherEarning, setTeacherEarning] = useState(null); // NEW: for teacher earnings
  const allowedTags = ['business', 'computer', 'math', 'science', 'language'];
  // Use correct localStorage keys
  const [role] = useState(localStorage.getItem('userRole'));
  const [token] = useState(localStorage.getItem('authToken'));
  const navigate = useNavigate();

  useEffect(() => {
    if (!role || !token) {
      navigate('/login');
      return;
    }

    const fetchProfile = async () => {
      try {
        console.log('Fetching profile:', `/auth/${role}/me`);
        const res = await fetch(`/auth/${role}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error('Failed to fetch profile');
        const data = await res.json();
        setUser(data);
      } catch (err) {
        setError('Error fetching profile: ' + err.message);
        console.error('Error fetching profile:', err.message);
      }
    };

    const fetchCourses = async () => {
      try {
        console.log('Fetching courses:', `/courses/${role}`);
        const res = await fetch(`/courses/${role}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error('Failed to fetch courses');
        const data = await res.json();
        setCourses(data);
      } catch (err) {
        setError('Error fetching courses: ' + err.message);
        console.error('Error fetching courses:', err.message);
      }
    };

    // NEW: Fetch teacher earnings if role is teacher
    const fetchEarning = async () => {
      if (role === 'teacher') {
        try {
          const res = await fetch('/api/earning', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setTeacherEarning(data.earning || 0);
          }
        } catch (err) {
          setTeacherEarning(null);
        }
      }
    };

    fetchProfile();
    fetchCourses();
    fetchEarning(); // NEW
  }, [role, token, navigate]);

  const handleCreateCourse = () => {
    setShowModal(true);
    setCourseForm({
      name: '',
      description: '',
      startDate: '',
      tags: [],
      isFree: true,
      price: 0,
    });
    setFormError('');
  };

  const handleModalClose = () => {
    setShowModal(false);
    setFormError('');
  };

  const handleCourseFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'tags') {
      const tag = value;
      setCourseForm((prev) => ({
        ...prev,
        tags: checked
          ? [...prev.tags, tag]
          : prev.tags.filter((t) => t !== tag),
      }));
    } else if (name === 'isFree') {
      setCourseForm((prev) => ({
        ...prev,
        isFree: checked,
        price: checked ? 0 : prev.price,
      }));
    } else if (name === 'price') {
      setCourseForm((prev) => ({
        ...prev,
        price: Number(value),
      }));
    } else {
      setCourseForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleCourseFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    // Validation
    if (
      !courseForm.name ||
      !courseForm.description ||
      !courseForm.startDate ||
      courseForm.tags.length === 0 ||
      (courseForm.isFree === false && (!courseForm.price || courseForm.price <= 0))
    ) {
      setFormError('Please fill all required fields.');
      return;
    }
    try {
      const res = await fetch('/courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(courseForm),
      });
      if (!res.ok) {
        const data = await res.json();
        setFormError(data.error || 'Failed to create course');
        return;
      }
      const newCourse = await res.json();
      setCourses((prev) => [newCourse, ...prev]);
      setShowModal(false);
    } catch (err) {
      setFormError('Failed to create course');
    }
  };

  // Helper to get display name and role
  const displayName =
    (user?.name && user?.surname)
      ? `${user.name} ${user.surname}`
      : localStorage.getItem('userName') || 'User';
  const displayRole = user?.role || role || localStorage.getItem('userRole') || 'N/A';

  // Helper: check if student is enrolled in a course
  const isEnrolled = (course) => {
    if (!user || !course.enrolledStudents) return false;
    return course.enrolledStudents.some(
      (s) => (s._id || s) === user._id
    );
  };

  // Search handler
  const handleSearchChange = (e) => {
    setSearch(e.target.value);
  };

  // The handleSearchSubmit function sends a query to the backend using fetch:
  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    setSearching(true);
    setError('');
    if (searchTab === 'courses') {
      try {
        // Use regex search for "alike" (partial) matches
        const endpoint = role === 'student'
          ? `/courses?status=active${search ? `&name=${encodeURIComponent(search)}` : ''}`
          : `/courses/${role}?name=${encodeURIComponent(search)}`;
        const res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to search courses');
        const data = await res.json();
        setCourses(data); // Updates the displayed course list
      } catch (err) {
        setError('Error searching courses: ' + err.message);
      } finally {
        setSearching(false);
      }
    } else if (searchTab === 'teachers') {
      try {
        // Use regex search for "alike" (partial) matches for teachers
        const res = await fetch(`/courses/search/teachers?name=${encodeURIComponent(search)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to search teachers');
        const data = await res.json();
        setTeachers(data); // Updates the displayed teacher list
      } catch (err) {
        setError('Error searching teachers: ' + err.message);
      } finally {
        setSearching(false);
      }
    }
  };

  // Enroll/Unenroll handlers for students
  const handleEnroll = async (courseId) => {
    const course = courses.find(c => c._id === courseId);
    if (course && !course.isFree) {
      setPayCourse(course);
      return;
    }
    try {
      const res = await fetch(`/courses/${courseId}/enroll`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to enroll');
        return;
      }
      // Refresh courses
      setCourses((prev) =>
        prev.map((c) =>
          c._id === courseId
            ? { ...c, enrolledStudents: [...(c.enrolledStudents || []), user._id] }
            : c
        )
      );
    } catch (err) {
      setError('Failed to enroll');
    }
  };

  const handleUnenroll = async (courseId) => {
    try {
      const res = await fetch(`/courses/${courseId}/unenroll`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to unenroll');
        return;
      }
      setCourses((prev) =>
        prev.map((c) =>
          c._id === courseId
            ? { ...c, enrolledStudents: (c.enrolledStudents || []).filter((id) => (id._id || id) !== user._id) }
            : c
        )
      );
    } catch (err) {
      setError('Failed to unenroll');
    }
  };

  if (error) return <p className="error-message">{error}</p>;
  if (!user) return <p className="loading">Loading profile...</p>;

  return (
    <div className="dashboard-container">
      <Sidebar />
      
      <div className="dashboard-content-wrapper">
        <div className="profile-section">
          <img
            src={user.profilePicture || '/images/profil.png'}
            alt="Profile"
            className="profile-img"
          />
          <h2>{displayName}</h2>
          <p className="user-role"><strong></strong> {displayRole}</p>
        </div>
        
        <div className="dashboard-content">
          {/* Teacher earnings display */}
          {role === 'teacher' && (
            <div className="earnings-card">
              <h3>Total Earnings</h3>
              <div className="earnings-amount">
                ${teacherEarning !== null ? teacherEarning : '...'}
              </div>
            </div>
          )}

          <div className="courses-section">
            <h3>Your Courses</h3>
            {/* Search Tabs for students */}
            {role === 'student' && (
              <div className="search-tabs">
                <button
                  type="button"
                  className={`tab-btn ${searchTab === 'courses' ? 'active' : ''}`}
                  onClick={() => setSearchTab('courses')}
                >
                  Courses
                </button>
                <button
                  type="button"
                  className={`tab-btn ${searchTab === 'teachers' ? 'active' : ''}`}
                  onClick={() => setSearchTab('teachers')}
                >
                  Teachers
                </button>
              </div>
            )}
            {/* Search bar */}
            <form onSubmit={handleSearchSubmit} className="search-form">
              <input
                type="text"
                placeholder={searchTab === 'teachers' ? "Search teachers by name..." : "Search courses by name..."}
                value={search}
                onChange={handleSearchChange}
              />
              <button type="submit" className="search-btn" disabled={searching}>
                {searching ? 'Searching...' : 'Search'}
              </button>
            </form>
            {/* Teacher search results */}
            {role === 'student' && searchTab === 'teachers' ? (
              <ul className="teacher-list">
                {teachers.length === 0 ? (
                  <li className="no-results">No teachers found.</li>
                ) : (
                  teachers.map(teacher => (
                    <li key={teacher._id} className="teacher-card">
                      <h4>{teacher.name} {teacher.surname}</h4>
                      <p><strong>Email:</strong> {teacher.email}</p>
                      {teacher.aboutMe && <p><strong>About:</strong> {teacher.aboutMe}</p>}
                    </li>
                  ))
                )}
              </ul>
            ) : searchTab === 'courses' && (
              <>
                {role === 'teacher' && (
                  <button onClick={handleCreateCourse} className="create-course-btn">
                    + Create Course
                  </button>
                )}
                <ul className="course-list">
                  {courses.length === 0 ? (
                    <li className="no-courses">No courses available.</li>
                  ) : (
                    courses.map(course => (
                      <li
                        key={course._id}
                        className="course-card"
                        onClick={e => {
                          // Prevent navigation if clicking on enroll/unenroll buttons
                          if (
                            e.target.tagName === 'BUTTON' ||
                            e.target.closest('button')
                          ) return;
                          localStorage.setItem('selectedCourseId', course._id);
                          navigate('/dashboard/course');
                        }}
                      >
                        {/* Course Picture */}
                        <img
                          src={course.pictureUrl || '/images/default-course.png'}
                          alt="Course"
                          className="course-img"
                          onError={e => { e.target.onerror = null; e.target.src = '/images/default-course.png'; }}
                        />
                        <h4>{course.name}</h4>
                        <p className="course-description">{course.description}</p>
                        <div className="course-meta">
                          <p><strong>Status:</strong> {course.status}</p>
                          <p><strong>Start Date:</strong> {new Date(course.startDate).toLocaleDateString()}</p>
                        </div>
                        {/* Student enroll/unenroll buttons */}
                        {role === 'student' && (
                          isEnrolled(course) ? (
                            <button
                              className="unenroll-btn"
                              onClick={ev => { ev.stopPropagation(); handleUnenroll(course._id); }}
                            >
                              Unenroll
                            </button>
                          ) : (
                            <button
                              className={`enroll-btn ${course.isFree ? '' : 'paid'}`}
                              onClick={ev => { ev.stopPropagation(); handleEnroll(course._id); }}
                            >
                              {course.isFree ? 'Enroll' : `Pay & Enroll ($${course.price})`}
                            </button>
                          )
                        )}
                        {/* Show enrolled status */}
                        {role === 'student' && isEnrolled(course) && (
                          <div className="enrolled-status">Enrolled</div>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              </>
            )}
          </div>
          {/* Modal for course creation */}
          {showModal && (
            <div className="modal-overlay">
              <div className="modal">
                <h2>Create New Course</h2>
                <form onSubmit={handleCourseFormSubmit} className="course-form">
                  <label>
                    Name*
                    <input
                      type="text"
                      name="name"
                      value={courseForm.name}
                      onChange={handleCourseFormChange}
                      required
                    />
                  </label>
                  <label>
                    Description*
                    <textarea
                      name="description"
                      value={courseForm.description}
                      onChange={handleCourseFormChange}
                      required
                    />
                  </label>
                  <label>
                    Start Date*
                    <input
                      type="date"
                      name="startDate"
                      value={courseForm.startDate}
                      onChange={handleCourseFormChange}
                      required
                    />
                  </label>
                  <div className="form-group">
                    <span>Tags*</span>
                    <div className="tags-checkboxes">
                      {allowedTags.map(tag => (
                        <label key={tag} className="tag-label">
                          <input
                            type="checkbox"
                            name="tags"
                            value={tag}
                            checked={courseForm.tags.includes(tag)}
                            onChange={handleCourseFormChange}
                          />
                          {tag}
                        </label>
                      ))}
                    </div>
                  </div>
                  <label className="free-course">
                    <input
                      type="checkbox"
                      name="isFree"
                      checked={courseForm.isFree}
                      onChange={e => handleCourseFormChange({
                        target: {
                          name: 'isFree',
                          checked: e.target.checked,
                        }
                      })}
                    />
                    Free Course
                  </label>
                  {!courseForm.isFree && (
                    <label>
                      Price*
                      <input
                        type="number"
                        name="price"
                        min="1"
                        value={courseForm.price}
                        onChange={handleCourseFormChange}
                        required
                      />
                    </label>
                  )}
                  {formError && <div className="form-error">{formError}</div>}
                  <div className="modal-actions">
                    <button type="submit" className="create-btn">Create</button>
                    <button type="button" className="cancel-btn" onClick={handleModalClose}>Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* Payment Modal for paid course */}
          {payCourse && (
            <Elements stripe={stripePromise}>
              <PaymentModal
                course={payCourse}
                token={token}
                user={user}
                onClose={() => setPayCourse(null)}
                onSuccess={() => {
                  setCourses((prev) =>
                    prev.map((c) =>
                      c._id === payCourse._id
                        ? { ...c, enrolledStudents: [...(c.enrolledStudents || []), user._id] }
                        : c
                    )
                  );
                }}
              />
            </Elements>
          )}
        </div>
      </div>
      
      {/* Internal CSS Styles */}
      <style jsx>{`
        .dashboard-container {
          display: flex;
          min-height: 100vh;
          background-color: #f5f7fa;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        
        .dashboard-content-wrapper {
          flex: 1;
          padding: 25px;
          overflow-y: auto;
        }
        
        .profile-section {
          display: flex;
          align-items: center;
          padding: 20px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.05);
          margin-bottom: 25px;
        }
        
        .profile-img {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          object-fit: cover;
          border: 3px solid #eaeaea;
          margin-right: 20px;
        }
        
        .user-role {
          color: #666;
          font-size: 0.95rem;
        }
        
        .earnings-card {
          background: linear-gradient(135deg, #6a11cb 0%, #2575fc 100%);
          color: white;
          padding: 20px;
          border-radius: 12px;
          margin-bottom: 25px;
          box-shadow: 0 6px 15px rgba(37, 117, 252, 0.3);
        }
        
        .earnings-amount {
          font-size: 2rem;
          font-weight: 700;
          margin-top: 5px;
        }
        
        .courses-section {
          background: white;
          border-radius: 12px;
          padding: 25px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.05);
        }
        
        .search-tabs {
          display: flex;
          gap: 10px;
          margin-bottom: 15px;
        }
        
        .tab-btn {
          padding: 8px 20px;
          border-radius: 20px;
          border: 1px solid #ddd;
          background: #f8f9fa;
          cursor: pointer;
          transition: all 0.3s;
        }
        
        .tab-btn.active {
          background: #1976d2;
          color: white;
          border-color: #1976d2;
        }
        
        .search-form {
          display: flex;
          gap: 10px;
          margin-bottom: 20px;
        }
        
        .search-form input {
          flex: 1;
          padding: 12px 15px;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 1rem;
        }
        
        .search-btn {
          padding: 12px 25px;
          background: #1976d2;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.3s;
        }
        
        .search-btn:hover {
          background: #1565c0;
        }
        
        .search-btn:disabled {
          background: #90caf9;
          cursor: not-allowed;
        }
        
        .create-course-btn {
          background: #28a745;
          color: white;
          border: none;
          padding: 12px 20px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          margin-bottom: 20px;
          transition: background 0.3s;
        }
        
        .create-course-btn:hover {
          background: #218838;
        }
        
        .course-list, .teacher-list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 20px;
          padding: 0;
          list-style: none;
        }
        
        .course-card, .teacher-card {
          background: white;
          border-radius: 10px;
          overflow: hidden;
          box-shadow: 0 4px 8px rgba(0,0,0,0.08);
          transition: transform 0.3s, box-shadow 0.3s;
          padding: 20px;
          border: 1px solid #eee;
          position: relative;
        }
        
        .course-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 6px 15px rgba(0,0,0,0.1);
        }
        
        .course-img {
          width: 100%;
          height: 160px;
          object-fit: cover;
          border-radius: 8px;
          margin-bottom: 15px;
          background: #f0f0f0;
          border: 1px solid #ddd;
        }
        
        .course-description {
          color: #555;
          font-size: 0.95rem;
          margin: 10px 0;
          height: 60px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        
        .course-meta {
          font-size: 0.9rem;
          color: #666;
          margin: 10px 0;
        }
        
        .enroll-btn, .unenroll-btn {
          width: 100%;
          padding: 10px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 600;
          transition: background 0.3s;
          margin-top: 10px;
        }
        
        .enroll-btn {
          background: #4caf50;
          color: white;
        }
        
        .enroll-btn.paid {
          background: #1976d2;
        }
        
        .enroll-btn:hover {
          opacity: 0.9;
        }
        
        .unenroll-btn {
          background: #f44336;
          color: white;
        }
        
        .enrolled-status {
          color: #388e3c;
          text-align: center;
          font-weight: 500;
          margin-top: 8px;
        }
        
        .no-courses, .no-results {
          text-align: center;
          color: #666;
          padding: 20px;
          grid-column: 1 / -1;
        }
        
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
        }
        
        .modal {
          background: white;
          border-radius: 12px;
          padding: 30px;
          width: 90%;
          max-width: 500px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        
        .course-form {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        
        .course-form label {
          display: flex;
          flex-direction: column;
          gap: 5px;
          font-weight: 500;
        }
        
        .course-form input, .course-form textarea {
          padding: 12px;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-size: 1rem;
        }
        
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        
        .tags-checkboxes {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        
        .tag-label {
          background: #eef7ff;
          padding: 8px 15px;
          border-radius: 20px;
          cursor: pointer;
          transition: background 0.3s;
        }
        
        .tag-label:hover {
          background: #d1e7ff;
        }
        
        .free-course {
          flex-direction: row;
          gap: 10px;
          align-items: center;
        }
        
        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 15px;
        }
        
        .create-btn {
          background: #28a745;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 6px;
          cursor: pointer;
        }
        
        .cancel-btn {
          background: #f0f0f0;
          color: #333;
          border: none;
          padding: 10px 20px;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.3s;
        }
        
        .cancel-btn:hover {
          background: #e0e0e0;
        }
        
        .form-error {
          color: #f44336;
          background: #ffebee;
          padding: 10px;
          border-radius: 6px;
          margin: 10px 0;
        }
        
        .success-message {
          color: #28a745;
          background: #e8f5e9;
          padding: 10px;
          border-radius: 6px;
          margin: 10px 0;
        }
        
        .error-message {
          color: #f44336;
          padding: 20px;
          text-align: center;
          background: #ffebee;
          border-radius: 8px;
          margin: 20px;
        }
        
        .loading {
          text-align: center;
          padding: 40px;
          color: #666;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;