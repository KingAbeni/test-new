import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EditableProfile from './EditableProfile';
import Sidebar from '../components/Sidebar'; // Adjust path if needed

const Profile = () => {
  const { userId } = useParams();
  const role = localStorage.getItem('userRole');

  // Always use EditableProfile, passing userId if present
  return (
    <>
      <Sidebar />
      <div style={{ maxWidth: 600, margin: '40px auto', background: '#fff', borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.08)', padding: 32 }}>
      <EditableProfile role={role} userId={userId} />
      </div>
    </>
  );
};

export default Profile;
