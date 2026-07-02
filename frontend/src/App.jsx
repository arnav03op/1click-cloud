import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import AIChatWidget from './components/AIChatWidget';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [view, setView] = useState('login'); // 'login', 'register'

  useEffect(() => {
    if (token) {
      setView('dashboard');
    }
  }, [token]);

  if (token) {
    return (
      <>
        <Dashboard setToken={setToken} />
        <AIChatWidget />
      </>
    );
  }

  if (view === 'register') {
    return <Register onSwitchToLogin={() => setView('login')} />;
  }

  return <Login setToken={setToken} onSwitchToRegister={() => setView('register')} />;
}
