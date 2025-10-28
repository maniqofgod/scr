import React, { useState, useEffect } from 'react';
import axios from '../api/axiosConfig';
import './CustomerServicePanel.css';

const CustomerServicePanel = () => {
  const [messages, setMessages] = useState([]);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    try {
      // For now, we'll use mock data since we don't have a CS backend yet
      setMessages([
        {
          id: 1,
          userId: 1,
          username: 'john_doe',
          email: 'john@example.com',
          subject: 'Issue with video upload',
          message: 'I cannot upload videos. Getting error 500.',
          status: 'pending',
          createdAt: '2025-01-01T10:00:00Z',
          replies: []
        },
        {
          id: 2,
          userId: 2,
          username: 'jane_smith',
          email: 'jane@example.com',
          subject: 'Schedule feature not working',
          message: 'The video schedule feature is not working properly.',
          status: 'replied',
          createdAt: '2025-01-02T14:30:00Z',
          replies: [
            {
              id: 1,
              adminId: 1,
              message: 'We are investigating this issue.',
              createdAt: '2025-01-02T15:00:00Z'
            }
          ]
        }
      ]);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleReply = async () => {
    if (!selectedMessage || !reply.trim()) return;

    setLoading(true);
    try {
      // Mock reply functionality
      const newReply = {
        id: selectedMessage.replies.length + 1,
        adminId: 1, // Current admin ID
        message: reply,
        createdAt: new Date().toISOString()
      };

      setMessages(prevMessages =>
        prevMessages.map(msg =>
          msg.id === selectedMessage.id
            ? {
                ...msg,
                status: 'replied',
                replies: [...msg.replies, newReply]
              }
            : msg
        )
      );

      setSelectedMessage(prev => ({
        ...prev,
        status: 'replied',
        replies: [...prev.replies, newReply]
      }));

      setReply('');
      alert('Reply sent successfully!');
    } catch (error) {
      console.error('Error sending reply:', error);
      alert('Error sending reply');
    } finally {
      setLoading(false);
    }
  };

  const markAsResolved = async (messageId) => {
    try {
      setMessages(prevMessages =>
        prevMessages.map(msg =>
          msg.id === messageId
            ? { ...msg, status: 'resolved' }
            : msg
        )
      );
      alert('Message marked as resolved');
    } catch (error) {
      console.error('Error marking as resolved:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#ffc107';
      case 'replied': return '#17a2b8';
      case 'resolved': return '#28a745';
      default: return '#6c757d';
    }
  };

  return (
    <div className="cs-panel">
      <div className="cs-header">
        <h3>Customer Service</h3>
        <p>Manage customer inquiries and support tickets</p>
      </div>

      <div className="cs-content">
        <div className="messages-list">
          <h4>Customer Messages ({messages.length})</h4>
          {messages.map(message => (
            <div
              key={message.id}
              className={`message-item ${selectedMessage?.id === message.id ? 'selected' : ''}`}
              onClick={() => setSelectedMessage(message)}
            >
              <div className="message-header">
                <div className="message-info">
                  <strong>{message.username}</strong>
                  <span className="email">{message.email}</span>
                </div>
                <div className="message-meta">
                  <span
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(message.status) }}
                  >
                    {message.status}
                  </span>
                  <span className="date">
                    {new Date(message.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="message-subject">{message.subject}</div>
              <div className="message-preview">
                {message.message.substring(0, 100)}...
              </div>
            </div>
          ))}
        </div>

        <div className="message-details">
          {selectedMessage ? (
            <>
              <div className="message-detail-header">
                <h4>{selectedMessage.subject}</h4>
                <div className="message-actions">
                  <button
                    className="btn-resolve"
                    onClick={() => markAsResolved(selectedMessage.id)}
                    disabled={selectedMessage.status === 'resolved'}
                  >
                    Mark as Resolved
                  </button>
                </div>
              </div>

              <div className="message-thread">
                <div className="original-message">
                  <div className="message-author">
                    <strong>{selectedMessage.username}</strong>
                    <span className="message-date">
                      {new Date(selectedMessage.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="message-content">
                    {selectedMessage.message}
                  </div>
                </div>

                {selectedMessage.replies.map(reply => (
                  <div key={reply.id} className="reply-message admin-reply">
                    <div className="message-author">
                      <strong>Admin</strong>
                      <span className="message-date">
                        {new Date(reply.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="message-content">
                      {reply.message}
                    </div>
                  </div>
                ))}
              </div>

              {selectedMessage.status !== 'resolved' && (
                <div className="reply-section">
                  <h5>Reply to Customer</h5>
                  <textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Type your reply here..."
                    rows="4"
                  />
                  <button
                    className="btn-reply"
                    onClick={handleReply}
                    disabled={loading || !reply.trim()}
                  >
                    {loading ? 'Sending...' : 'Send Reply'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="no-selection">
              <p>Select a message to view details and reply</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerServicePanel;