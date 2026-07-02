import React, { useState, useEffect, useRef } from 'react';
import Resources from './Resources';
import Budgets from './Budgets';
import ActivityFeed from './ActivityFeed';
import OverviewPage from './OverviewPage';
import AuditLogs from './AuditLogs';
import { isAdmin } from '../auth';
import './Dashboard.css';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: '▦' },
  { id: 'resources', label: 'Resources', icon: '▣' },
  { id: 'budgets', label: 'Budgets & Billing', icon: '$' },
  { id: 'activity', label: 'Activity Feed', icon: '◉' },
  ...(isAdmin() ? [{ id: 'logs', label: 'Audit Logs', icon: '≡' }] : [])
];

export default function Dashboard({ setToken }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [activities, setActivities] = useState(() => {
    const saved = localStorage.getItem('activityFeed');
    if (!saved) return [];
    try {
      return JSON.parse(saved).filter(a => a.type !== 'CHAT');
    } catch { return []; }
  });
  const username = localStorage.getItem('username') || 'User';
  const eventSourceRef = useRef(null);

  // Global SSE connection — persists across all pages
  useEffect(() => {
    const connect = () => {
      console.log('[1Click SSE] Connecting to notification stream...');
      const eventSource = new EventSource('http://localhost:8084/api/notifications/stream');
      eventSourceRef.current = eventSource;

      eventSource.addEventListener('connected', (event) => {
        console.log('[1Click SSE] Connected:', event.data);
        setSseConnected(true);
      });

      eventSource.addEventListener('activity', (event) => {
        console.log('[1Click SSE] Activity received:', event.data);
        try {
          const activity = JSON.parse(event.data);
          if (activity.type === 'CHAT') return;

          const newActivity = { ...activity, timestamp: new Date().toISOString(), id: Date.now() + Math.random() };
          setActivities((prev) => {
            const updated = [newActivity, ...prev].slice(0, 50);
            localStorage.setItem('activityFeed', JSON.stringify(updated));
            return updated;
          });
        } catch (err) {
          console.error('[1Click SSE] Failed to parse activity:', err);
        }
      });

      eventSource.onerror = (error) => {
        console.error('[1Click SSE] Error, will reconnect in 5s:', error);
        setSseConnected(false);
        eventSource.close();
        eventSourceRef.current = null;
        // Auto-reconnect after 5 seconds
        setTimeout(connect, 5000);
      };
    };

    connect();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('roles');
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    setToken(null);
  };

  const handleNavClick = (id) => {
    setActiveTab(id);
    setSidebarOpen(false);
  };

  const getServiceName = () => {
    switch (activeTab) {
      case 'overview': return 'Console Home';
      case 'resources': return 'Resource Manager';
      case 'budgets': return 'Budget & Billing';
      case 'activity': return 'Activity Feed';
      case 'logs': return 'Audit Logs';
      default: return 'Console';
    }
  };

  const getPageTitle = () => {
    switch (activeTab) {
      case 'overview': return 'Dashboard';
      case 'resources': return 'Resources';
      case 'budgets': return 'Budgets & Billing';
      case 'activity': return 'Activity Feed';
      case 'logs': return 'Audit Logs';
      default: return '';
    }
  };

  const handleClearActivities = () => {
    setActivities([]);
    localStorage.removeItem('activityFeed');
  };

  return (
    <div>
      {/* ── Top Navbar ── */}
      <nav className="topbar">
        <div className="topbar-left">
          <button 
            className="topbar-hamburger" 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
          >
            ≡
          </button>
          <div className="topbar-logo" onClick={() => handleNavClick('overview')}>
            <img src="/new-logo.png" alt="1Click Logo" className="topbar-logo-image" />
            <span className="topbar-logo-text">1Click</span>
          </div>
          <div className="topbar-divider" />
          <span className="topbar-service-name">{getServiceName()}</span>
        </div>
        <div className="topbar-right">
          {/* SSE status indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span className={`status-dot ${sseConnected ? 'green' : 'red'}`} style={{ width: '6px', height: '6px' }} />
            <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
              {sseConnected ? 'Live' : 'Offline'}
            </span>
          </div>
          <div className="topbar-user">
            <span className="topbar-username">{username}</span>
          </div>
          <button className="topbar-logout" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </nav>

      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`sidebar-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
              title={item.label}
            >
              <span className="sidebar-item-icon">{item.icon}</span>
              <span className="sidebar-item-label">{item.label}</span>
            </button>
          ))}
          <a
            className="sidebar-item"
            href="http://localhost:16686"
            target="_blank"
            rel="noopener noreferrer"
            title="Distributed Traces (Jaeger)"
          >
            <span className="sidebar-item-icon">🔍</span>
            <span className="sidebar-item-label">Distributed Traces</span>
          </a>
        </div>
        <div className="sidebar-footer">
          1Click Cloud Console v1.0
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Main Content ── */}
      <main className="content-area">
        {/* Breadcrumb */}
        <div className="breadcrumb">
          <a href="#" onClick={(e) => { e.preventDefault(); handleNavClick('overview'); }}>1Click</a>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{getPageTitle()}</span>
        </div>

        {/* Page content */}
        {activeTab === 'overview' && <OverviewPage onNavigate={handleNavClick} activities={activities} />}
        {activeTab === 'resources' && <Resources />}
        {activeTab === 'budgets' && <Budgets />}
        {activeTab === 'activity' && (
          <ActivityFeed 
            activities={activities} 
            connected={sseConnected} 
            onClear={handleClearActivities} 
          />
        )}
        {activeTab === 'logs' && <AuditLogs />}
      </main>
    </div>
  );
}
