import React from 'react';

export default function ActivityFeed({ activities = [], connected = false, onClear }) {

  const getActionColor = (action) => {
    switch (action) {
      case 'BUDGET_CREATED': return 'var(--success)';
      case 'PROVISIONED': return 'var(--accent-blue)';
      case 'TERMINATED': return 'var(--danger)';
      default: return 'var(--text-secondary)';
    }
  };

  const getActionBadgeClass = (action) => {
    switch (action) {
      case 'BUDGET_CREATED': return 'badge-active';
      case 'PROVISIONED': return 'badge-info';
      case 'TERMINATED': return 'badge-terminated';
      default: return 'badge-info';
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <h2>Activity Feed</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span className={`status-dot ${connected ? 'green' : 'red'}`} />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              {connected ? 'Live' : 'Disconnected'}
            </span>
          </div>
        </div>
        {activities.length > 0 && onClear && (
          <button className="btn btn-secondary btn-sm" onClick={onClear}>
            Clear feed
          </button>
        )}
      </div>

      {/* Activity List */}
      <div className="aws-card">
        <div className="aws-card-header">
          <h4>Real-time Events ({activities.length})</h4>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Streaming via SSE
          </span>
        </div>
        {activities.length === 0 ? (
          <div className="empty-state">

            <p>Listening for new events...</p>
            <p style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
              Provision or terminate resources to see events appear here in real-time.
            </p>
          </div>
        ) : (
          <div>
            {activities.map((activity, idx) => (
              <div 
                key={activity.id || idx} 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  borderBottom: idx < activities.length - 1 ? '1px solid var(--border-divider)' : 'none',
                  transition: 'var(--transition-fast)',
                }}
              >
                {/* Status dot */}
                <div 
                  className="status-dot"
                  style={{ 
                    background: getActionColor(activity.action),
                    boxShadow: `0 0 6px ${getActionColor(activity.action)}40`,
                    flexShrink: 0
                  }} 
                />

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span className={`badge ${getActionBadgeClass(activity.action)}`}>
                      {activity.action?.replace('_', ' ')}
                    </span>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activity.resourceName}
                    </span>
                  </div>
                </div>

                {/* Timestamp */}
                <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {activity.timestamp ? new Date(activity.timestamp).toLocaleTimeString() : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
