import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

const DEFAULT_COURSE_IMAGE = '/images/default-course.png';

const CourseProfile = () => {
  const { courseId: paramCourseId } = useParams();
  const navigate = useNavigate();
  // Use param if present, else fallback to localStorage
  const courseId = paramCourseId || localStorage.getItem('selectedCourseId');
  const [course, setCourse] = useState(null);
  const [user, setUser] = useState(null);
  const [role] = useState(localStorage.getItem('userRole'));
  const [token] = useState(localStorage.getItem('authToken'));
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [pictureUploading, setPictureUploading] = useState(false);
  const [pictureError, setPictureError] = useState('');
  const [materials, setMaterials] = useState([]);
  const [liveSession, setLiveSession] = useState(null);
  const [liveUrl, setLiveUrl] = useState('');
  const [materialUploading, setMaterialUploading] = useState(false);
  const [materialError, setMaterialError] = useState('');
  const [materialFile, setMaterialFile] = useState(null);
  // BBB: create meeting and store link in liveSession
  const [bbbLoading, setBbbLoading] = useState(false);
  const [bbbError, setBbbError] = useState('');
  const [bbbRecordings, setBbbRecordings] = useState([]);
  const [bbbRecordingsLoading, setBbbRecordingsLoading] = useState(false);
  const [bbbRecordingsError, setBbbRecordingsError] = useState('');

  // Fetch course profile and user info
  useEffect(() => {
    if (!token || !role) return;
    if (!courseId) {
      setError('No course selected.');
      return;
    }
    const fetchCourse = async () => {
      try {
        const res = await fetch(`/courses/${courseId}/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to fetch course');
        const data = await res.json();
        setCourse({
          ...data,
          // Ensure pictureUrl is set for frontend display
          pictureUrl: data.picture || null
        });
        setEditForm({
          name: data.name,
          description: data.description,
          startDate: data.startDate?.slice(0, 10),
          tags: data.tags || [],
          isFree: data.isFree,
          price: data.price,
        });
      } catch (err) {
        setError('Could not load course.');
      }
    };
    const fetchUser = async () => {
      try {
        const res = await fetch(`/auth/${role}/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error();
        setUser(await res.json());
      } catch {
        setUser(null);
      }
    };
    const fetchMaterials = async () => {
      try {
        const res = await fetch(`/courses/${courseId}/materials`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) setMaterials(await res.json());
      } catch {}
    };
    const fetchLiveSession = async () => {
      try {
        const res = await fetch(`/courses/${courseId}/live-session`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) setLiveSession(await res.json());
      } catch {}
    };
    const fetchBbbRecordings = async () => {
      setBbbRecordingsLoading(true);
      setBbbRecordingsError('');
      try {
        const res = await fetch(`/courses/${courseId}/bbb/recordings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        setBbbRecordings(data.recordings || []);
      } catch {
        setBbbRecordingsError('Could not load BBB recordings');
      } finally {
        setBbbRecordingsLoading(false);
      }
    };
    fetchCourse();
    fetchUser();
    fetchMaterials();
    fetchLiveSession();
    fetchBbbRecordings();
  }, [courseId, token, role]);

  // Helpers
  const isEnrolled = () => {
    if (!user || !course?.enrolledStudents) return false;
    return course.enrolledStudents.some(s => (s._id || s) === user._id);
  };

  // Student: enroll/unenroll
  const handleEnroll = async () => {
    try {
      const res = await fetch(`/courses/${courseId}/enroll`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      setCourse(c => ({
        ...c,
        enrolledStudents: [...(c.enrolledStudents || []), user._id]
      }));
    } catch {
      setError('Failed to enroll');
    }
  };
  const handleUnenroll = async () => {
    try {
      const res = await fetch(`/courses/${courseId}/unenroll`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      setCourse(c => ({
        ...c,
        enrolledStudents: (c.enrolledStudents || []).filter(id => (id._id || id) !== user._id)
      }));
    } catch {
      setError('Failed to unenroll');
    }
  };

  // Teacher: remove student
  const handleRemoveStudent = async (studentId) => {
    try {
      const res = await fetch(`/courses/${courseId}/students/${studentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      setCourse(c => ({
        ...c,
        enrolledStudents: (c.enrolledStudents || []).filter(s => (s._id || s) !== studentId)
      }));
    } catch {
      setError('Failed to remove student');
    }
  };

  // Teacher: update course
  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'tags') {
      setEditForm(f => ({
        ...f,
        tags: checked
          ? [...f.tags, value]
          : f.tags.filter(t => t !== value)
      }));
    } else if (name === 'isFree') {
      setEditForm(f => ({
        ...f,
        isFree: checked,
        price: checked ? 0 : f.price
      }));
    } else {
      setEditForm(f => ({
        ...f,
        [name]: type === 'number' ? Number(value) : value
      }));
    }
  };
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/courses/${courseId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editForm)
      });
      if (!res.ok) throw new Error();
      setEditing(false);
      // Refresh course
      const data = await res.json();
      setCourse(data);
    } catch {
      setError('Failed to update course');
    }
  };

  // Teacher: delete course
  const handleDeleteCourse = async () => {
    if (!window.confirm('Delete this course?')) return;
    try {
      const res = await fetch(`/courses/${courseId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      navigate('/dashboard');
    } catch {
      setError('Failed to delete course');
    }
  };

  // Course picture: upload/delete
  const handlePictureUpload = async (e) => {
    setPictureError('');
    setPictureUploading(true);
    const file = e.target.files[0];
    if (!file) {
      setPictureUploading(false);
      return;
    }
    const formData = new FormData();
    // Backend expects 'image' as the field name
    formData.append('image', file);
    try {
      const res = await fetch(`/courses/${courseId}/picture`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      // Backend returns { picture: ... }
      setCourse(c => ({ ...c, pictureUrl: data.picture }));
    } catch {
      setPictureError('Failed to upload picture');
    } finally {
      setPictureUploading(false);
    }
  };
  const handlePictureDelete = async () => {
    setPictureError('');
    try {
      const res = await fetch(`/courses/${courseId}/picture`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      setCourse(c => ({ ...c, pictureUrl: null }));
    } catch {
      setPictureError('Failed to delete picture');
    }
  };

  // Materials: download
  const handleDownloadMaterial = async (idx) => {
    window.open(`/courses/${courseId}/materials/${idx}/download`, '_blank');
  };

  // Material upload
  const handleMaterialFileChange = (e) => {
    setMaterialFile(e.target.files[0]);
    setMaterialError('');
  };

  const handleMaterialUpload = async (e) => {
    e.preventDefault();
    setMaterialError('');
    setMaterialUploading(true);
    if (!materialFile) {
      setMaterialError('Please select a file.');
      setMaterialUploading(false);
      return;
    }
    const formData = new FormData();
    // Backend expects 'file' as the field name
    formData.append('file', materialFile);
    try {
      const res = await fetch(`/courses/${courseId}/materials`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (!res.ok) throw new Error();
      setMaterialFile(null);
      // Refresh materials list
      const res2 = await fetch(`/courses/${courseId}/materials`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res2.ok) setMaterials(await res2.json());
    } catch {
      setMaterialError('Failed to upload material');
    } finally {
      setMaterialUploading(false);
    }
  };

  // Live session: start/end (teacher)
  const handleStartLive = async () => {
    try {
      const res = await fetch(`/courses/${courseId}/live-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ url: liveUrl })
      });
      if (!res.ok) throw new Error();
      setLiveSession(await res.json());
      setLiveUrl('');
    } catch {
      setError('Failed to start live session');
    }
  };
  const handleEndLive = async () => {
    try {
      const res = await fetch(`/courses/${courseId}/live-session`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ url: liveSession.url })
      });
      if (!res.ok) throw new Error();
      setLiveSession(null);
    } catch {
      setError('Failed to end live session');
    }
  };

  const handleCreateBBBMeeting = async () => {
    setBbbLoading(true);
    setBbbError('');
    try {
      const res = await fetch(`/courses/${courseId}/bbb/meeting`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setBbbError(data.error ? `Could not create BBB meeting: ${data.error}` : 'Could not create BBB meeting');
        setBbbLoading(false);
        return;
      }
      // Refresh live session info
      const liveRes = await fetch(`/courses/${courseId}/live-session`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (liveRes.ok) setLiveSession(await liveRes.json());
    } catch (err) {
      setBbbError('Could not create BBB meeting: Network or server error');
    } finally {
      setBbbLoading(false);
    }
  };

  const navigateToProfile = (userId, role) => {
    navigate(`/profile/${userId}?role=${role}`);
  };

  if (error) return <div style={{ color: 'red' }}>{error}</div>;
  if (!course) return <div>Loading...</div>;

  return (
    <div style={{ display: 'flex', background: '#f7f8fa', minHeight: '100vh' }}>
      <Sidebar />
      <div
        style={{
          maxWidth: 800,
          margin: '32px auto',
          padding: 32,
          flex: 1,
          background: '#fff',
          borderRadius: 16,
          boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
        }}
      >
        <h2 style={{ fontSize: 32, fontWeight: 700, marginBottom: 24, color: '#2d3748' }}>Course Profile</h2>
        <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start', marginBottom: 24 }}>
          <img
            src={course.pictureUrl || DEFAULT_COURSE_IMAGE}
            alt="Course"
            style={{
              width: 140,
              height: 140,
              objectFit: 'cover',
              borderRadius: 12,
              border: '2px solid #e2e8f0',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              background: '#f1f5f9',
            }}
            onError={e => { e.target.onerror = null; e.target.src = DEFAULT_COURSE_IMAGE; }}
          />
          <div>
            {/* Make teacher name clickable */}
            <h3
              style={{ fontSize: 24, fontWeight: 600, marginBottom: 8, color: '#2b6cb0', cursor: 'pointer', textDecoration: 'underline' }}
              onClick={() => navigateToProfile(course.instructor?._id || course.instructor, 'teacher')}
            >
              {course.name}
            </h3>
            {/* Teacher's name below course name, clickable */}
            {course.instructor && (
              <div
                style={{ color: '#3182ce', fontWeight: 500, cursor: 'pointer', textDecoration: 'underline', marginBottom: 8 }}
                onClick={() => navigateToProfile(course.instructor?._id || course.instructor, 'teacher')}
              >
                {course.instructor.name
                  ? `${course.instructor.name} ${course.instructor.surname}`
                  : course.instructor.username
                    ? course.instructor.username
                    : 'Teacher'}
              </div>
            )}
            <p style={{ marginBottom: 8, color: '#4a5568' }}>{course.description}</p>
            <p style={{ marginBottom: 4 }}><strong>Status:</strong> <span style={{ color: '#3182ce' }}>{course.status}</span></p>
            <p style={{ marginBottom: 4 }}><strong>Start Date:</strong> {new Date(course.startDate).toLocaleDateString()}</p>
            <p style={{ marginBottom: 4 }}><strong>Tags:</strong> <span style={{ color: '#718096' }}>{course.tags?.join(', ')}</span></p>
            <p style={{ marginBottom: 8 }}><strong>Price:</strong> <span style={{ color: course.isFree ? '#38a169' : '#e53e3e' }}>{course.isFree ? 'Free' : `$${course.price}`}</span></p>
            {/* Course picture controls (teacher only) */}
            {role === 'teacher' && (
              <div style={{ marginTop: 8 }}>
                <input type="file" accept="image/*" onChange={handlePictureUpload} disabled={pictureUploading} style={{ marginRight: 8 }} />
                <button
                  onClick={handlePictureDelete}
                  disabled={pictureUploading}
                  style={{
                    background: '#e53e3e',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    padding: '4px 12px',
                    cursor: 'pointer',
                  }}
                >
                  Delete Picture
                </button>
                {pictureError && <div style={{ color: '#e53e3e', marginTop: 4 }}>{pictureError}</div>}
              </div>
            )}
          </div>
        </div>
        {/* Edit course (teacher only) */}
        {role === 'teacher' && (
          <div style={{ marginTop: 16 }}>
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                style={{
                  background: '#3182ce',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  padding: '8px 20px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginBottom: 8,
                }}
              >
                Edit Course
              </button>
            ) : (
              <form onSubmit={handleEditSubmit} style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  type="text"
                  name="name"
                  value={editForm.name}
                  onChange={handleEditChange}
                  required
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #cbd5e0' }}
                />
                <textarea
                  name="description"
                  value={editForm.description}
                  onChange={handleEditChange}
                  required
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #cbd5e0', minHeight: 60 }}
                />
                <input
                  type="date"
                  name="startDate"
                  value={editForm.startDate}
                  onChange={handleEditChange}
                  required
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #cbd5e0', maxWidth: 180 }}
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" name="isFree" checked={editForm.isFree} onChange={e => handleEditChange({ target: { name: 'isFree', checked: e.target.checked } })} />
                  Free
                </label>
                {!editForm.isFree && (
                  <input
                    type="number"
                    name="price"
                    value={editForm.price}
                    min="1"
                    onChange={handleEditChange}
                    required
                    style={{ padding: 8, borderRadius: 4, border: '1px solid #cbd5e0', maxWidth: 120 }}
                  />
                )}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="submit"
                    style={{
                      background: '#38a169',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      padding: '8px 20px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    style={{
                      background: '#a0aec0',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      padding: '8px 20px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <button
              onClick={handleDeleteCourse}
              style={{
                background: '#e53e3e',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                padding: '8px 20px',
                fontWeight: 600,
                cursor: 'pointer',
                marginTop: 8,
              }}
            >
              Delete Course
            </button>
          </div>
        )}
        {/* Enroll/Unenroll (student only) */}
        {role === 'student' && (
          <div style={{ marginTop: 16 }}>
            {isEnrolled() ? (
              <button
                onClick={handleUnenroll}
                style={{
                  background: '#e53e3e',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  padding: '8px 20px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Unenroll
              </button>
            ) : (
              <button
                onClick={handleEnroll}
                style={{
                  background: '#38a169',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  padding: '8px 20px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Enroll
              </button>
            )}
          </div>
        )}
        {/* Enrolled students (teacher only) */}
        {role === 'teacher' && (
          <div style={{ marginTop: 32 }}>
            <h4 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8, color: '#2d3748' }}>Enrolled Students</h4>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {(course.enrolledStudents || []).length === 0 && <li style={{ color: '#718096' }}>No students enrolled.</li>}
              {(course.enrolledStudents || []).map(s => (
                <li key={s._id || s} style={{ marginBottom: 6, display: 'flex', alignItems: 'center' }}>
                  {/* Make student name clickable */}
                  <span
                    style={{ flex: 1, color: '#3182ce', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => navigateToProfile(s._id || s, 'student')}
                  >
                    {s.name ? `${s.name} ${s.surname}` : s._id || s}
                  </span>
                  <button
                    style={{
                      background: '#e53e3e',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      padding: '4px 12px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      marginLeft: 8,
                    }}
                    onClick={() => handleRemoveStudent(s._id || s)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {/* Materials (all users can download) */}
        <div style={{ marginTop: 32 }}>
          <h4 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8, color: '#2d3748' }}>Materials</h4>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {materials.length === 0 && <li style={{ color: '#718096' }}>No materials.</li>}
            {materials.map((mat, idx) => (
              <li key={idx} style={{ marginBottom: 6, display: 'flex', alignItems: 'center' }}>
                <span style={{ flex: 1 }}>{mat.name || `Material ${idx + 1}`}</span>
                <button
                  style={{
                    background: '#3182ce',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    padding: '4px 12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    marginLeft: 8,
                  }}
                  onClick={() => handleDownloadMaterial(idx)}
                >
                  Download
                </button>
              </li>
            ))}
          </ul>
          {/* Teacher: upload material */}
          {role === 'teacher' && (
            <form style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }} onSubmit={handleMaterialUpload}>
              <input
                type="file"
                name="material"
                onChange={handleMaterialFileChange}
                disabled={materialUploading}
                style={{ flex: 1 }}
              />
              <button
                type="submit"
                disabled={materialUploading || !materialFile}
                style={{
                  background: '#38a169',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  padding: '6px 18px',
                  fontWeight: 600,
                  cursor: materialUploading || !materialFile ? 'not-allowed' : 'pointer',
                }}
              >
                {materialUploading ? 'Uploading...' : 'Upload'}
              </button>
              {materialError && <div style={{ color: '#e53e3e', marginLeft: 8 }}>{materialError}</div>}
            </form>
          )}
        </div>
        {/* Live session */}
        <div style={{ marginTop: 32 }}>
          <h4 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8, color: '#2d3748' }}>Live Session</h4>
          {/* BBB meeting creation for teacher */}
          {role === 'teacher' && (
            <div style={{ marginBottom: 12 }}>
              <button
                onClick={handleCreateBBBMeeting}
                disabled={bbbLoading}
                style={{
                  background: '#3182ce',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  padding: '6px 18px',
                  fontWeight: 600,
                  cursor: bbbLoading ? 'not-allowed' : 'pointer',
                  marginRight: 8,
                }}
              >
                {bbbLoading ? 'Creating BBB Meeting...' : 'Create BigBlueButton Meeting'}
              </button>
              {bbbError && <span style={{ color: '#e53e3e', marginLeft: 8 }}>{bbbError}</span>}
            </div>
          )}
          {/* Show BBB link if available */}
          {liveSession && liveSession.liveSession && liveSession.liveSession.url ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <a
                href={liveSession.liveSession.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: '#3182ce',
                  fontWeight: 500,
                  textDecoration: 'underline',
                  wordBreak: 'break-all',
                }}
              >
                {liveSession.liveSession.url}
              </a>
              {role === 'teacher' && (
                <button
                  onClick={handleEndLive}
                  style={{
                    background: '#e53e3e',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    padding: '6px 18px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  End Session
                </button>
              )}
            </div>
          ) : (
            // Only show manual live session input if not BBB
            role === 'teacher' && (
              <form
                onSubmit={e => { e.preventDefault(); handleStartLive(); }}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <input
                  type="text"
                  value={liveUrl}
                  onChange={e => setLiveUrl(e.target.value)}
                  placeholder="Live session URL"
                  required
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #cbd5e0', flex: 1 }}
                />
                <button
                  type="submit"
                  style={{
                    background: '#3182ce',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    padding: '6px 18px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Start Live Session
                </button>
              </form>
            )
          )}
        </div>
        {/* BBB Recordings */}
        <div style={{ marginTop: 32 }}>
          <h4 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8, color: '#2d3748' }}>BBB Recordings</h4>
          {bbbRecordingsLoading ? (
            <div>Loading recordings...</div>
          ) : bbbRecordingsError ? (
            <div style={{ color: 'red' }}>{bbbRecordingsError}</div>
          ) : bbbRecordings.length === 0 ? (
            <div style={{ color: '#718096' }}>No recordings found.</div>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {bbbRecordings.map(rec => (
                <li key={rec.recordID} style={{ marginBottom: 8, display: 'flex', alignItems: 'center' }}>
                  <span style={{ flex: 1 }}>Recording: {rec.recordID}</span>
                  <a
                    href={rec.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: '#3182ce',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      padding: '6px 18px',
                      fontWeight: 600,
                      textDecoration: 'none',
                      marginLeft: 8,
                    }}
                  >
                    View/Download
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseProfile;