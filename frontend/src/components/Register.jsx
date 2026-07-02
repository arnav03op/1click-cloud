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
      setSuccess('Account created successfully! Redirecting to sign in...');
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
    <div className="auth-container">
      <div className="auth-card animate-fade-in">
        <div className="auth-logo">
          <img src="/new-logo.png" alt="1Click Logo" className="auth-logo-image" />
          <div className="auth-logo-text">1Click</div>
        </div>
        
        <h2 className="auth-title">Create account</h2>
        <p className="auth-subtitle">Get started with cloud resource management</p>
        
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
            <label>Email address</label>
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
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        
        <div className="auth-footer">
          Already have an account? <a href="#" onClick={(e) => { e.preventDefault(); onSwitchToLogin(); }}>Sign in</a>
        </div>
      </div>
    </div>
  );
}
