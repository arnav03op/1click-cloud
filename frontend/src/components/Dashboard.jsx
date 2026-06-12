import React, { useState } from 'react';
import Resources from './Resources';
import Budgets from './Budgets';
import ActivityFeed from './ActivityFeed';

export default function Dashboard({ setToken }) {
  const [activeTab, setActiveTab] = useState('resources');
  const username = localStorage.getItem('username') || 'User';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setToken(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Top Navbar */}
      <nav style={{ background: '#ffffff', borderBottom: '1px solid var(--border-color)', height: '56px', padding: '0 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', height: '100%' }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a', fontWeight: 700, letterSpacing: '-0.5px' }}>
            1click
          </h2>
          <div className="flex gap-4" style={{ height: '100%' }}>
            <button 
              style={{ background: 'transparent', border: 'none', borderBottom: activeTab === 'resources' ? '2px solid var(--primary-color)' : '2px solid transparent', color: activeTab === 'resources' ? 'var(--primary-color)' : 'var(--text-secondary)', fontWeight: activeTab === 'resources' ? 600 : 500, cursor: 'pointer', fontSize: '0.9rem', transition: 'var(--transition)', height: '100%', padding: '0 0.5rem' }}
              onClick={() => setActiveTab('resources')}
            >
              Resources
            </button>
            <button 
              style={{ background: 'transparent', border: 'none', borderBottom: activeTab === 'budgets' ? '2px solid var(--primary-color)' : '2px solid transparent', color: activeTab === 'budgets' ? 'var(--primary-color)' : 'var(--text-secondary)', fontWeight: activeTab === 'budgets' ? 600 : 500, cursor: 'pointer', fontSize: '0.9rem', transition: 'var(--transition)', height: '100%', padding: '0 0.5rem' }}
              onClick={() => setActiveTab('budgets')}
            >
              Budgets & Billing
            </button>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>Welcome, {username}</span>
          <button className="btn btn-secondary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.8rem' }} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: '1.5rem', maxWidth: '1600px', margin: '0 auto', width: '100%', display: 'grid', gridTemplateColumns: '1fr 350px', gap: '1.5rem', alignItems: 'start' }}>
        <div style={{ minWidth: 0 }}>
          {activeTab === 'resources' && <Resources />}
          {activeTab === 'budgets' && <Budgets />}
        </div>
        <div style={{ position: 'sticky', top: '2rem', height: 'calc(100vh - 120px)' }}>
          <ActivityFeed />
        </div>
      </main>
    </div>
  );
}
