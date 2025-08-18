import React, { useEffect, useState } from 'react';
import ProfilePictureUpload from './ProfilePictureUpload';
import PasswordUpdate from './PasswordUpdate';

const EditableProfile = ({ role, userId }) => {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [profilePictureUrl, setProfilePictureUrl] = useState('/images/profil.png');
  const isMe = !userId;

  useEffect(() => {
    const endpoint = userId
      ? `/auth/${role}/${userId}`
      : `/auth/${role}/me`;
    fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
    })
      .then(res => res.json())
      .then(data => {
        setProfile(data);
        setForm(data);
        setProfilePictureUrl(data.profilePicture || '/images/profil.png');
      });
  }, [role, userId]);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = e => {
    e.preventDefault();
    fetch(`/auth/${role}/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
      body: JSON.stringify(form)
    }).then(() => alert('Profile updated'));
  };

  // Callback to refresh profile picture after upload
  const refreshProfilePicture = () => {
    const endpoint = userId
      ? `/auth/${role}/${userId}`
      : `/auth/${role}/me`;
    fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
      },
    })
      .then(res => res.json())
      .then(data => {
        setProfilePictureUrl(data.profilePicture || '/images/profil.png');
      });
  };

  const styles = {
    container: {
      maxWidth: '800px',
      margin: '0 auto',
      padding: '40px 24px',
      backgroundColor: '#ffffff',
      borderRadius: '12px',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      lineHeight: '1.6'
    },
    loading: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '200px',
      fontSize: '18px',
      color: '#6b7280',
      backgroundColor: '#f9fafb',
      borderRadius: '8px',
      margin: '20px'
    },
    header: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      marginBottom: '32px',
      paddingBottom: '24px',
      borderBottom: '2px solid #f1f5f9'
    },
    profileImage: {
      width: '120px',
      height: '120px',
      borderRadius: '50%',
      objectFit: 'cover',
      marginBottom: '20px',
      border: '4px solid #e2e8f0',
      boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)'
    },
    name: {
      margin: '0 0 8px 0',
      fontSize: '28px',
      fontWeight: '700',
      color: '#1e293b',
      textAlign: 'center'
    },
    infoSection: {
      marginBottom: '32px'
    },
    infoItem: {
      margin: '12px 0',
      fontSize: '16px',
      color: '#4b5563'
    },
    label: {
      fontWeight: '600',
      color: '#374151',
      marginRight: '8px'
    },
    form: {
      backgroundColor: '#f8fafc',
      padding: '24px',
      borderRadius: '8px',
      border: '1px solid #e2e8f0',
      marginBottom: '24px'
    },
    formTitle: {
      margin: '0 0 20px 0',
      fontSize: '20px',
      fontWeight: '600',
      color: '#1e293b',
      borderBottom: '2px solid #3b82f6',
      paddingBottom: '8px'
    },
    input: {
      width: '100%',
      padding: '12px 16px',
      marginBottom: '16px',
      border: '1px solid #d1d5db',
      borderRadius: '6px',
      fontSize: '16px',
      backgroundColor: '#ffffff',
      transition: 'all 0.2s ease',
      outline: 'none',
      boxSizing: 'border-box'
    },
    inputFocus: {
      borderColor: '#3b82f6',
      boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)'
    },
    textarea: {
      width: '100%',
      padding: '12px 16px',
      marginBottom: '16px',
      border: '1px solid #d1d5db',
      borderRadius: '6px',
      fontSize: '16px',
      backgroundColor: '#ffffff',
      transition: 'all 0.2s ease',
      outline: 'none',
      boxSizing: 'border-box',
      minHeight: '100px',
      resize: 'vertical',
      fontFamily: 'inherit'
    },
    submitButton: {
      backgroundColor: '#3b82f6',
      color: 'white',
      border: 'none',
      padding: '12px 24px',
      borderRadius: '6px',
      fontSize: '16px',
      fontWeight: '500',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      outline: 'none'
    },
    submitButtonHover: {
      backgroundColor: '#2563eb',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 8px rgba(59, 130, 246, 0.3)'
    },
    componentsSection: {
      display: 'flex',
      flexDirection: 'column',
      gap: '24px',
      marginTop: '32px'
    }
  };

  if (!profile) {
    return (
      <div style={styles.loading}>
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <img
          src={profilePictureUrl}
          alt="Profile"
          style={styles.profileImage}
        />
        <h2 style={styles.name}>{profile.name} {profile.surname}</h2>
      </div>
      
      <div style={styles.infoSection}>
        <p style={styles.infoItem}>
          <span style={styles.label}>Role:</span>
          {profile.role}
        </p>
        <p style={styles.infoItem}>
          <span style={styles.label}>Email:</span>
          {profile.email}
        </p>
        {profile.aboutMe && (
          <p style={styles.infoItem}>
            <span style={styles.label}>About:</span>
            {profile.aboutMe}
          </p>
        )}
      </div>

      {isMe && (
        <div style={styles.form}>
          <h3 style={styles.formTitle}>Edit Profile</h3>
          <div onSubmit={handleSubmit}>
            <input
              name="name"
              value={form.name || ''}
              onChange={handleChange}
              placeholder="Name"
              style={styles.input}
              onFocus={(e) => {
                e.target.style.borderColor = styles.inputFocus.borderColor;
                e.target.style.boxShadow = styles.inputFocus.boxShadow;
              }}
              onBlur={(e) => {
                e.target.style.borderColor = styles.input.border.split(' ')[2];
                e.target.style.boxShadow = 'none';
              }}
            />
            <input
              name="surname"
              value={form.surname || ''}
              onChange={handleChange}
              placeholder="Surname"
              style={styles.input}
              onFocus={(e) => {
                e.target.style.borderColor = styles.inputFocus.borderColor;
                e.target.style.boxShadow = styles.inputFocus.boxShadow;
              }}
              onBlur={(e) => {
                e.target.style.borderColor = styles.input.border.split(' ')[2];
                e.target.style.boxShadow = 'none';
              }}
            />
            {role === 'teacher' && (
              <textarea
                name="aboutMe"
                value={form.aboutMe || ''}
                onChange={handleChange}
                placeholder="About Me"
                style={styles.textarea}
                onFocus={(e) => {
                  e.target.style.borderColor = styles.inputFocus.borderColor;
                  e.target.style.boxShadow = styles.inputFocus.boxShadow;
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = styles.textarea.border.split(' ')[2];
                  e.target.style.boxShadow = 'none';
                }}
              />
            )}
            <button
              type="submit"
              style={styles.submitButton}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = styles.submitButtonHover.backgroundColor;
                e.target.style.transform = styles.submitButtonHover.transform;
                e.target.style.boxShadow = styles.submitButtonHover.boxShadow;
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = styles.submitButton.backgroundColor;
                e.target.style.transform = 'none';
                e.target.style.boxShadow = 'none';
              }}
            >
              Update Profile
            </button>
          </div>
        </div>
      )}

      {isMe && (
        <div style={styles.componentsSection}>
          <ProfilePictureUpload role={role} onUpload={refreshProfilePicture} />
          <PasswordUpdate role={role} />
        </div>
      )}
    </div>
  );
};

export default EditableProfile;