import React, { useState, useEffect } from 'react';

export default function ActivityFeed() {
  const [activities, setActivities] = useState(() => {
    const saved = localStorage.getItem('activityFeed');
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return parsed.filter(a => a.type !== 'CHAT');
    } catch {
      return [];
    }
  });
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // Connect directly to the notification service to avoid gateway buffering
    const eventSource = new EventSource('http://localhost:8084/api/notifications/stream');

    eventSource.addEventListener('connected', (event) => {
      console.log('SSE Connected:', event.data);
      setConnected(true);
    });

    eventSource.addEventListener('activity', (event) => {
      console.log('Activity received:', event.data);
      try {
        const activity = JSON.parse(event.data);
        if (activity.type === 'CHAT') return; // Ignore chat messages in the main activity feed
        
        // Add a timestamp for UI purposes and unshift to top of list
        const newActivity = { ...activity, timestamp: new Date().toISOString(), id: Date.now() + Math.random() };
        
        setActivities((prev) => {
          const updated = [newActivity, ...prev].slice(0, 50); // Keep last 50 activities
          localStorage.setItem('activityFeed', JSON.stringify(updated));
          return updated;
        });
      } catch (err) {
        console.error('Failed to parse activity data', err);
      }
    });

    eventSource.onerror = (error) => {
      console.error('SSE Error:', error);
      setConnected(false);
      eventSource.close();
      
      // Auto-reconnect logic could go here if needed, 
      // but EventSource auto-reconnects natively most of the time.
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const getActionIcon = (action) => {
    const color = getActionColor(action);
    return (
      <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: color, marginTop: '0.3rem', boxShadow: `0 0 6px ${color}60` }}></div>
    );
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'BUDGET_CREATED': return '#10b981'; // green
      case 'PROVISIONED': return '#3b82f6'; // blue
      case 'TERMINATED': return '#ef4444'; // red
      default: return 'var(--text-secondary)';
    }
  };

  return (
    <div style={{ padding: '1rem', height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>Live Activity Feed</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
          <span style={{ 
            width: '8px', 
            height: '8px', 
            borderRadius: '50%', 
            backgroundColor: connected ? '#10b981' : '#ef4444',
            boxShadow: connected ? '0 0 8px #10b981' : 'none'
          }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>{connected ? 'Live' : 'Disconnected'}</span>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingRight: '0.5rem' }}>
        {activities.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem', fontSize: '0.9rem', fontStyle: 'italic' }}>
            Listening for new events...
          </div>
        ) : (
          activities.map((activity) => (
            <div 
              key={activity.id} 
              style={{ 
                display: 'flex', 
                gap: '1rem', 
                alignItems: 'flex-start',
                padding: '0.75rem',
                backgroundColor: '#ffffff',
                boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                borderRadius: '4px',
                border: '1px solid var(--border-color)',
                borderLeft: `3px solid ${getActionColor(activity.action)}`,
                animation: 'slideIn 0.15s ease-out forwards'
              }}
            >
              <div>{getActionIcon(activity.action)}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                  {activity.action.replace('_', ' ')}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                  {activity.resourceName}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', opacity: 0.7 }}>
                  {new Date(activity.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(-10px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
