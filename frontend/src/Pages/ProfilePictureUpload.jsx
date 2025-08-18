import React, { useState } from 'react';

const ProfilePictureUpload = ({ role }) => {
  const [file, setFile] = useState(null);

  const handleUpload = async () => {
    const formData = new FormData();
    formData.append('image', file); // <-- change field name to 'image'

    await fetch(`/auth/${role}/me/profile-picture`, {
      method: 'POST',
      body: formData,
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    alert('Profile picture uploaded');
  };

  const handleDelete = async () => {
    await fetch(`/auth/${role}/me/profile-picture`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
    });
    alert('Profile picture deleted');
  };

  return (
    <div>
      <h4>Profile Picture</h4>
      <input type="file" onChange={(e) => setFile(e.target.files[0])} />
      <button onClick={handleUpload}>Upload</button>
      <button onClick={handleDelete}>Delete</button>
    </div>

    
  );
};

export default ProfilePictureUpload;
