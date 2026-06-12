import React, { useState } from 'react';
import { api } from '../api';
import './Auth.css';

export default function Login({ setToken, onSwitchToRegister }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login({ username, password });
      if (res.token) {
        localStorage.setItem('token', res.token);
        localStorage.setItem('username', res.username);
        setToken(res.token);
      } else {
        setError('Login failed: ' + (res.message || 'Unknown error'));
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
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
        
        <h2 className="auth-title">Welcome Back</h2>
        <p className="auth-subtitle">Sign in to access your cloud workspace</p>
        
        {error && <div className="auth-badge auth-badge-error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="auth-input-group">
            <label>Username</label>
            <input 
              type="text" 
              className="auth-input" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter your username"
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
              placeholder="Enter your password"
              required 
            />
          </div>
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>
        
        <div className="auth-footer">
          Don't have an account? <a href="#" onClick={(e) => { e.preventDefault(); onSwitchToRegister(); }}>Register here</a>
        </div>
      </div>
    </div>
  );
}
