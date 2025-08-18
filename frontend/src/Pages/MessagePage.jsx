import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';

const MessagePage = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('authToken');
  const role = localStorage.getItem('userRole');

  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true);
      const res = await fetch(`/messages/me?role=${role}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setMessages(await res.json());
      }
      setLoading(false);
    };
    fetchMessages();
  }, [role, token]);

  const markAsRead = async (id) => {
    await fetch(`/messages/${id}/read`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
    setMessages(msgs => msgs.map(m => m._id === id ? { ...m, read: true } : m));
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f7f8fa' }}>
      <Sidebar />
      <div style={{ flex: 1, padding: 32 }}>
        <h2 style={{ marginBottom: 24 }}>Messages</h2>
        {loading ? (
          <div>Loading...</div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {messages.length === 0 && <li>No messages.</li>}
            {messages.map(msg => (
              <li key={msg._id} style={{ marginBottom: 16, background: '#fff', padding: 16, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                <div>
                  <strong>From:</strong> {msg.fromModel} {msg.from?.name ? `${msg.from.name} ${msg.from.surname}` : ''}
                </div>
                <div>
                  <strong>Date:</strong> {new Date(msg.date).toLocaleString()}
                </div>
                <div style={{ margin: '8px 0' }}>
                  {msg.content}
                </div>
                {!msg.read && (
                  <button
                    onClick={() => markAsRead(msg._id)}
                    style={{ background: '#3182ce', color: '#fff', border: 'none', borderRadius: 4, padding: '4px 12px', cursor: 'pointer' }}
                  >
                    Mark as read
                  </button>
                )}
                {msg.read && <span style={{ color: '#38a169' }}>Read</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MessagePage;
