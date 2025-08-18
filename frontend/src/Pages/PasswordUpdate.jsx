import React, { useState } from 'react';


const PasswordUpdate = ({ role }) => {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: ''
  });

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    const res = await fetch(`/auth/${role}/me/password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify(form)
    });

    if (res.ok) {
      alert('Password updated');
    } else {
      alert('Password update failed');
    }
  };

  return (
    <div>
      <h4>Update Password</h4>
      <form onSubmit={handleSubmit}>
        <input type="password" name="currentPassword" placeholder="Current Password" onChange={handleChange} />
        <input type="password" name="newPassword" placeholder="New Password" onChange={handleChange} />
        <button type="submit">Update</button>
      </form>
    </div>
  );
};

export default PasswordUpdate;
