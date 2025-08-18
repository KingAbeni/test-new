import React, { useEffect, useState } from 'react';

const API = 'http://localhost:5000';

const Admin = () => {
  const [token, setToken] = useState(localStorage.getItem('adminToken') || '');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [createForm, setCreateForm] = useState({ email: '', name: '', surname: '', password: '' });
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [editTeacherId, setEditTeacherId] = useState('');
  const [editTeacherForm, setEditTeacherForm] = useState({ name: '', surname: '', email: '' });
  const [editStudentId, setEditStudentId] = useState('');
  const [editStudentForm, setEditStudentForm] = useState({ name: '', surname: '', email: '' });
  const [editAdminId, setEditAdminId] = useState('');
  const [editAdminForm, setEditAdminForm] = useState({ name: '', surname: '', email: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch teachers, students, admins
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/admin/teachers`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.ok ? res.json() : [])
      .then(data => setTeachers(data))
      .catch(() => setTeachers([]));
    fetch(`${API}/admin/students`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.ok ? res.json() : [])
      .then(data => setStudents(data))
      .catch(() => setStudents([]));
    fetch(`${API}/admin/all`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.ok ? res.json() : [])
      .then(data => setAdmins(data))
      .catch(() => setAdmins([]));
  }, [token]);

  // Login handler
  const handleLogin = async e => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      if (!res.ok) throw new Error('Login failed');
      const data = await res.json();
      setToken(data.token);
      localStorage.setItem('adminToken', data.token);
      setSuccess('Logged in successfully');
    } catch (err) {
      setError('Login failed');
    }
  };

  // Create admin handler
  const handleCreateAdmin = async e => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(createForm)
      });
      if (!res.ok) throw new Error('Failed to create admin');
      setSuccess('Admin created');
      setCreateForm({ email: '', name: '', surname: '', password: '' });
    } catch (err) {
      setError('Failed to create admin');
    }
  };

  // Delete teacher
  const handleDeleteTeacher = async id => {
    if (!window.confirm('Delete this teacher?')) return;
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/teachers/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      setTeachers(t => t.filter(te => te._id !== id));
      setSuccess('Teacher deleted');
    } catch {
      setError('Failed to delete teacher');
    }
  };

  // Update teacher
  const handleUpdateTeacher = async id => {
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/teachers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editTeacherForm)
      });
      if (!res.ok) throw new Error();
      setSuccess('Teacher updated');
      setEditTeacherId('');
    } catch {
      setError('Failed to update teacher');
    }
  };

  // Delete student
  const handleDeleteStudent = async id => {
    if (!window.confirm('Delete this student?')) return;
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/students/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      setStudents(s => s.filter(st => st._id !== id));
      setSuccess('Student deleted');
    } catch {
      setError('Failed to delete student');
    }
  };

  // Update student
  const handleUpdateStudent = async id => {
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/students/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editStudentForm)
      });
      if (!res.ok) throw new Error();
      setSuccess('Student updated');
      setEditStudentId('');
    } catch {
      setError('Failed to update student');
    }
  };

  // Delete admin (seed admin only)
  const handleDeleteAdmin = async id => {
    if (!window.confirm('Delete this admin?')) return;
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      setAdmins(a => a.filter(ad => ad._id !== id));
      setSuccess('Admin deleted');
    } catch {
      setError('Failed to delete admin');
    }
  };

  // Update admin
  const handleUpdateAdmin = async id => {
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API}/admin/admin:${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editAdminForm)
      });
      if (!res.ok) throw new Error();
      setSuccess('Admin updated');
      setEditAdminId('');
    } catch {
      setError('Failed to update admin');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #e3eafc 0%, #f8fafc 100%)',
      fontFamily: 'Segoe UI, Arial, sans-serif',
      padding: 0,
      margin: 0
    }}>
      <div style={{
        maxWidth: 900,
        margin: '0 auto',
        padding: '32px 16px'
      }}>
        <h2 style={{
          fontSize: 32,
          fontWeight: 700,
          color: '#2563eb',
          marginBottom: 24,
          textAlign: 'center'
        }}>Admin Panel</h2>
        {/* Login */}
        {!token && (
          <form onSubmit={handleLogin} style={{
            background: '#fff',
            borderRadius: 12,
            boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
            padding: 24,
            marginBottom: 32,
            maxWidth: 400,
            margin: '0 auto'
          }}>
            <h3 style={{ marginBottom: 16 }}>Admin Login</h3>
            <input
              type="email"
              placeholder="Email"
              value={loginForm.email}
              onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))}
              required
              style={{ marginBottom: 12, padding: 10, borderRadius: 6, border: '1px solid #e5e7eb', width: '100%' }}
            />
            <input
              type="password"
              placeholder="Password"
              value={loginForm.password}
              onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))}
              required
              style={{ marginBottom: 12, padding: 10, borderRadius: 6, border: '1px solid #e5e7eb', width: '100%' }}
            />
            <button type="submit" style={{
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '10px 24px',
              fontWeight: 600,
              cursor: 'pointer',
              width: '100%'
            }}>Login</button>
            {error && <div style={{ color: '#e53e3e', marginTop: 8 }}>{error}</div>}
            {success && <div style={{ color: '#38a169', marginTop: 8 }}>{success}</div>}
          </form>
        )}
        {/* Create Admin */}
        {token && (
          <form onSubmit={handleCreateAdmin} style={{
            background: '#fff',
            borderRadius: 12,
            boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
            padding: 24,
            marginBottom: 32,
            maxWidth: 400,
            margin: '0 auto'
          }}>
            <h3 style={{ marginBottom: 16 }}>Create New Admin</h3>
            <input
              type="email"
              placeholder="Email"
              value={createForm.email}
              onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}
              required
              style={{ marginBottom: 12, padding: 10, borderRadius: 6, border: '1px solid #e5e7eb', width: '100%' }}
            />
            <input
              type="text"
              placeholder="Name"
              value={createForm.name}
              onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
              required
              style={{ marginBottom: 12, padding: 10, borderRadius: 6, border: '1px solid #e5e7eb', width: '100%' }}
            />
            <input
              type="text"
              placeholder="Surname"
              value={createForm.surname}
              onChange={e => setCreateForm(f => ({ ...f, surname: e.target.value }))}
              required
              style={{ marginBottom: 12, padding: 10, borderRadius: 6, border: '1px solid #e5e7eb', width: '100%' }}
            />
            <input
              type="password"
              placeholder="Password"
              value={createForm.password}
              onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
              required
              style={{ marginBottom: 12, padding: 10, borderRadius: 6, border: '1px solid #e5e7eb', width: '100%' }}
            />
            <button type="submit" style={{
              background: '#38a169',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '10px 24px',
              fontWeight: 600,
              cursor: 'pointer',
              width: '100%'
            }}>Create Admin</button>
            {error && <div style={{ color: '#e53e3e', marginTop: 8 }}>{error}</div>}
            {success && <div style={{ color: '#38a169', marginTop: 8 }}>{success}</div>}
          </form>
        )}
        {/* Teachers List */}
        {token && (
          <div style={{
            background: '#fff',
            borderRadius: 12,
            boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
            padding: 24,
            marginBottom: 32
          }}>
            <h3 style={{ marginBottom: 16 }}>Teachers</h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {teachers.map(teacher => (
                <li key={teacher._id} style={{
                  borderBottom: '1px solid #e5e7eb',
                  padding: '12px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16
                }}>
                  {editTeacherId === teacher._id ? (
                    <>
                      <input
                        type="text"
                        value={editTeacherForm.name}
                        onChange={e => setEditTeacherForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Name"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <input
                        type="text"
                        value={editTeacherForm.surname}
                        onChange={e => setEditTeacherForm(f => ({ ...f, surname: e.target.value }))}
                        placeholder="Surname"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <input
                        type="email"
                        value={editTeacherForm.email}
                        onChange={e => setEditTeacherForm(f => ({ ...f, email: e.target.value }))}
                        placeholder="Email"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <button
                        style={{
                          background: '#3182ce',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleUpdateTeacher(teacher._id)}
                      >Save</button>
                      <button
                        style={{
                          background: '#a0aec0',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => setEditTeacherId('')}
                      >Cancel</button>
                    </>
                  ) : (
                    <>
                      <span style={{ flex: 1 }}>
                        {teacher.name} {teacher.surname} ({teacher.email})
                      </span>
                      <button
                        style={{
                          background: '#3182ce',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          setEditTeacherId(teacher._id);
                          setEditTeacherForm({
                            name: teacher.name,
                            surname: teacher.surname,
                            email: teacher.email
                          });
                        }}
                      >Edit</button>
                      <button
                        style={{
                          background: '#e53e3e',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleDeleteTeacher(teacher._id)}
                      >Delete</button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {/* Students List */}
        {token && (
          <div style={{
            background: '#fff',
            borderRadius: 12,
            boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
            padding: 24,
            marginBottom: 32
          }}>
            <h3 style={{ marginBottom: 16 }}>Students</h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {students.map(student => (
                <li key={student._id} style={{
                  borderBottom: '1px solid #e5e7eb',
                  padding: '12px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16
                }}>
                  {editStudentId === student._id ? (
                    <>
                      <input
                        type="text"
                        value={editStudentForm.name}
                        onChange={e => setEditStudentForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Name"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <input
                        type="text"
                        value={editStudentForm.surname}
                        onChange={e => setEditStudentForm(f => ({ ...f, surname: e.target.value }))}
                        placeholder="Surname"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <input
                        type="email"
                        value={editStudentForm.email}
                        onChange={e => setEditStudentForm(f => ({ ...f, email: e.target.value }))}
                        placeholder="Email"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <button
                        style={{
                          background: '#3182ce',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleUpdateStudent(student._id)}
                      >Save</button>
                      <button
                        style={{
                          background: '#a0aec0',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => setEditStudentId('')}
                      >Cancel</button>
                    </>
                  ) : (
                    <>
                      <span style={{ flex: 1 }}>
                        {student.name} {student.surname} ({student.email})
                      </span>
                      <button
                        style={{
                          background: '#3182ce',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          setEditStudentId(student._id);
                          setEditStudentForm({
                            name: student.name,
                            surname: student.surname,
                            email: student.email
                          });
                        }}
                      >Edit</button>
                      <button
                        style={{
                          background: '#e53e3e',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleDeleteStudent(student._id)}
                      >Delete</button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {/* Admins List */}
        {token && (
          <div style={{
            background: '#fff',
            borderRadius: 12,
            boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
            padding: 24,
            marginBottom: 32
          }}>
            <h3 style={{ marginBottom: 16 }}>Admins</h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {admins.map(admin => (
                <li key={admin._id} style={{
                  borderBottom: '1px solid #e5e7eb',
                  padding: '12px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16
                }}>
                  {editAdminId === admin._id ? (
                    <>
                      <input
                        type="text"
                        value={editAdminForm.name}
                        onChange={e => setEditAdminForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Name"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <input
                        type="text"
                        value={editAdminForm.surname}
                        onChange={e => setEditAdminForm(f => ({ ...f, surname: e.target.value }))}
                        placeholder="Surname"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <input
                        type="email"
                        value={editAdminForm.email}
                        onChange={e => setEditAdminForm(f => ({ ...f, email: e.target.value }))}
                        placeholder="Email"
                        style={{ padding: 6, borderRadius: 4, border: '1px solid #e5e7eb' }}
                      />
                      <button
                        style={{
                          background: '#3182ce',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleUpdateAdmin(admin._id)}
                      >Save</button>
                      <button
                        style={{
                          background: '#a0aec0',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => setEditAdminId('')}
                      >Cancel</button>
                    </>
                  ) : (
                    <>
                      <span style={{ flex: 1 }}>
                        {admin.name} {admin.surname} ({admin.email})
                      </span>
                      <button
                        style={{
                          background: '#3182ce',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          setEditAdminId(admin._id);
                          setEditAdminForm({
                            name: admin.name,
                            surname: admin.surname,
                            email: admin.email
                          });
                        }}
                      >Edit</button>
                      <button
                        style={{
                          background: '#e53e3e',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          padding: '6px 14px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleDeleteAdmin(admin._id)}
                      >Delete</button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;
