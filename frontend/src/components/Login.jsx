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
        localStorage.setItem('roles', JSON.stringify(res.roles || []));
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
    <div className="auth-container">
      <div className="auth-card animate-fade-in">
        <div className="auth-logo">
          <img src="/new-logo.png" alt="1Click Logo" className="auth-logo-image" />
          <div className="auth-logo-text">1Click</div>
        </div>
        
        <h2 className="auth-title">Sign in</h2>
        <p className="auth-subtitle">Access your cloud management console</p>
        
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
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        
        <div className="auth-footer">
          New to 1Click? <a href="#" onClick={(e) => { e.preventDefault(); onSwitchToRegister(); }}>Create an account</a>
        </div>
      </div>
    </div>
  );
}
