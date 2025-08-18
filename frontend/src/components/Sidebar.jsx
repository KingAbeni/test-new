import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Sidebar.css'; // Add this line

const Sidebar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.clear();
    navigate('/Ver');
  };

  return (
    <aside className="sidebar">
      <h2 className="sidebar-title">Dashboard</h2>
      <nav className="sidebar-nav">
        <Link to="/dashboard" className="sidebar-link">Home</Link>
        <Link to="/profile/me" className="sidebar-link">Profile</Link>
        {/*<Link to="/messages" className="sidebar-link">Messages</Link>*/}
      </nav>
      <div style={{ flex: 1 }}></div>
      <button className="sidebar-logout-btn" onClick={handleLogout}>
        Logout
      </button>
    </aside>
  );
};

export default Sidebar;
