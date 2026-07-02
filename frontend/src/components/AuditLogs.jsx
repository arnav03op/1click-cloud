import React, { useState, useEffect } from 'react';
import { api } from '../api';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getLogs();
      setLogs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const getLogColor = (message) => {
    if (!message) return 'var(--text-primary)';
    const upperMsg = message.toUpperCase();
    if (upperMsg.includes('ERROR') || upperMsg.includes('EXCEPTION')) return 'var(--danger)';
    if (upperMsg.includes('WARN')) return 'var(--warning)';
    if (upperMsg.includes('SUCCESS') || upperMsg.includes('AUTHENTICATED')) return 'var(--success)';
    return 'var(--text-primary)';
  };

  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="page-header">
        <div>
          <h2>System Audit Logs</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Live diagnostic stream from Splunk Enterprise
          </p>
        </div>
        <button className="btn btn-secondary" onClick={fetchLogs} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh Logs'}
        </button>
      </div>

      <div className="aws-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#0a0a0c', border: '1px solid #333' }}>
        <div className="aws-card-header" style={{ borderBottom: '1px solid #333', backgroundColor: '#111' }}>
          <h4 style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>&gt;_ Splunk Terminal</h4>
        </div>
        
        <div className="aws-card-body" style={{ flex: 1, overflowY: 'auto', padding: '1rem', fontFamily: 'monospace', fontSize: '0.8125rem', lineHeight: '1.5' }}>
          {error ? (
            <div style={{ color: 'var(--danger)' }}>Error loading logs: {error}</div>
          ) : loading && logs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)' }}>Connecting to Splunk API...</div>
          ) : logs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)' }}>No logs found.</div>
          ) : (
            logs.map((log, idx) => {
              // Parse the JSON string
              let parsedLog;
              try {
                parsedLog = typeof log === 'string' ? JSON.parse(log) : log;
              } catch {
                parsedLog = { result: { _raw: String(log) } };
              }
              
              const rawMessage = parsedLog?.result?._raw || JSON.stringify(parsedLog);
              const timestamp = parsedLog?.result?._time || new Date().toISOString();

              return (
                <div key={idx} style={{ marginBottom: '0.5rem', display: 'flex', gap: '1rem' }}>
                  <span style={{ color: '#555', whiteSpace: 'nowrap' }}>
                    [{new Date(timestamp).toLocaleTimeString()}]
                  </span>
                  <span style={{ color: getLogColor(rawMessage), wordBreak: 'break-all' }}>
                    {rawMessage}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
