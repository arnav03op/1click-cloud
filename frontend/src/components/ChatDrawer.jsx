import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api';
import './ChatDrawer.css';

const ChatDrawer = ({ isOpen, onClose, entityType, entityId, entityName }) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && entityId) {
      fetchHistory();
    }
  }, [isOpen, entityId]);

  useEffect(() => {
    if (!isOpen) return;

    const eventSource = new EventSource('http://localhost:8084/api/notifications/stream');

    eventSource.addEventListener('activity', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'CHAT' && data.entityType === entityType && data.entityId === entityId) {
          setMessages((prev) => [...prev, data]);
        }
      } catch (err) {
        console.error('Error parsing SSE event', err);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [isOpen, entityType, entityId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const history = await api.getChatMessages(entityType, entityId);
      setMessages(history);
    } catch (err) {
      console.error('Failed to fetch chat history', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    try {
      await api.sendChatMessage({
        entityType,
        entityId,
        text: inputText
      });
      setInputText('');
    } catch (err) {
      console.error('Failed to send message', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="chat-drawer-overlay" onClick={onClose}>
      <div className="chat-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="chat-drawer-header">
          <h3>💬 Discussion: {entityName}</h3>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>

        <div className="chat-drawer-messages">
          {loading ? (
            <p className="chat-loading">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="chat-empty">No messages yet. Start the discussion!</p>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`chat-message ${msg.senderUsername === localStorage.getItem('username') || msg.senderUsername === 'admin' ? 'chat-message-own' : ''}`}>
                <div className="chat-message-sender">{msg.senderUsername}</div>
                <div className="chat-message-text">{msg.text}</div>
                <div className="chat-message-time">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="chat-drawer-input" onSubmit={handleSend}>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Message ${entityName}...`}
          />
          <button type="submit">Send</button>
        </form>
      </div>
    </div>
  );
};

export default ChatDrawer;
