import React, { useState } from 'react';
import { api } from '../api';
import './Auth.css';

export default function Register({ onSwitchToLogin }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await api.register({ username, email, password });
      setSuccess('Registration successful! Please login.');
      setTimeout(() => {
        onSwitchToLogin();
      }, 2000);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="light-auth-container">
      <div className="auth-card animate-fade-in">
        <div className="auth-logo-placeholder">
          <div className="auth-logo-icon">C</div>
          <div className="auth-logo-text">1click</div>
        </div>
        
        <h2 className="auth-title">Create Account</h2>
        <p className="auth-subtitle">Join us to manage your cloud resources</p>
        
        {error && <div className="auth-badge auth-badge-error">{error}</div>}
        {success && <div className="auth-badge auth-badge-success">{success}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="auth-input-group">
            <label>Username</label>
            <input 
              type="text" 
              className="auth-input" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Choose a username"
              required 
            />
          </div>
          <div className="auth-input-group">
            <label>Email</label>
            <input 
              type="email" 
              className="auth-input" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              required 
            />
          </div>
          <div className="auth-input-group">
            <label>Password</label>
            <input 
              type="password" 
              className="auth-input" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Create a password"
              required 
            />
          </div>
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
        
        <div className="auth-footer">
          Already have an account? <a href="#" onClick={(e) => { e.preventDefault(); onSwitchToLogin(); }}>Log in</a>
        </div>
      </div>
    </div>
  );
}
