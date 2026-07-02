import React, { useState, useEffect } from 'react';
import { api } from '../api';
import ChatDrawer from './ChatDrawer';

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pagination state for logs
  const [currentLogPage, setCurrentLogPage] = useState(0);
  const [totalLogPages, setTotalLogPages] = useState(0);
  const [totalLogElements, setTotalLogElements] = useState(0);

  // Pagination state for budgets
  const [currentBudgetPage, setCurrentBudgetPage] = useState(0);
  const [totalBudgetPages, setTotalBudgetPages] = useState(0);
  const [totalBudgetElements, setTotalBudgetElements] = useState(0);
  const budgetPageSize = 9;

  // Create form state
  const [isCreating, setIsCreating] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [totalBudget, setTotalBudget] = useState(1000);
  
  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatEntity, setActiveChatEntity] = useState(null);

  const logPageSize = 10;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bData, lData] = await Promise.all([
        api.getBudgets(currentBudgetPage, budgetPageSize),
        api.getBillingLogs(currentLogPage, logPageSize)
      ]);
      setBudgets(bData.content !== undefined ? bData.content : bData);
      setTotalBudgetPages(bData.totalPages || 0);
      setTotalBudgetElements(bData.totalElements || 0);
      
      setLogs(lData.content !== undefined ? lData.content : lData);
      setTotalLogPages(lData.totalPages || 0);
      setTotalLogElements(lData.totalElements || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentLogPage, currentBudgetPage]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createBudget({ teamName, totalBudget: Number(totalBudget) });
      setIsCreating(false);
      setTeamName('');
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const logStartIdx = currentLogPage * logPageSize + 1;
  const logEndIdx = Math.min((currentLogPage + 1) * logPageSize, totalLogElements);

  const budgetStartIdx = currentBudgetPage * budgetPageSize + 1;
  const budgetEndIdx = Math.min((currentBudgetPage + 1) * budgetPageSize, totalBudgetElements);

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <h2>Team Budgets</h2>
        <button className="btn btn-primary" onClick={() => setIsCreating(!isCreating)}>
          {isCreating ? 'Cancel' : '+ New Budget'}
        </button>
      </div>

      {/* Create Form */}
      {isCreating && (
        <div className="aws-card animate-fade-in" style={{ marginBottom: '1.5rem' }}>
          <div className="aws-card-header">
            <h4>Initialize Team Budget</h4>
          </div>
          <div className="aws-card-body">
            <form onSubmit={handleCreate} className="form-grid">
              <div className="input-group">
                <label>Team Name</label>
                <input type="text" className="input-field" value={teamName} onChange={e => setTeamName(e.target.value)} placeholder="e.g. Engineering" required />
              </div>
              <div className="input-group">
                <label>Total Budget ($)</label>
                <input type="number" step="100" className="input-field" value={totalBudget} onChange={e => setTotalBudget(e.target.value)} required />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreating(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Initialize</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Budget Cards */}
      {error ? (
        <div className="badge badge-terminated" style={{ padding: '0.75rem 1rem', fontSize: '0.875rem' }}>{error}</div>
      ) : loading ? (
        <div className="empty-state">
          <p style={{ animation: 'pulse 1.5s infinite' }}>Loading budgets...</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            {budgets.length === 0 ? (
              <div className="aws-card" style={{ gridColumn: '1 / -1' }}>
                <div className="empty-state">

                  <p>No budgets initialized yet. Click "New Budget" to get started.</p>
                </div>
              </div>
            ) : (
              budgets.map(b => {
                const remaining = b.totalBudget - b.usedBudget;
                const percentUsed = Math.min(100, (b.usedBudget / b.totalBudget) * 100);
                const barColor = percentUsed > 90 ? 'red' : percentUsed > 70 ? 'orange' : 'green';
                return (
                  <div key={b.id} className="aws-card">
                    <div className="aws-card-header">
                      <h4>{b.teamName}</h4>
                      <button 
                        className="btn btn-secondary btn-sm"
                        onClick={() => { setActiveChatEntity({ id: b.id, name: b.teamName }); setIsChatOpen(true); }}
                      >
                        Chat
                      </button>
                    </div>
                    <div className="aws-card-body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Budget Utilization
                        </span>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-heading)' }}>
                          {percentUsed.toFixed(1)}%
                        </span>
                      </div>
                      <div className="progress-bar" style={{ marginBottom: '0.75rem' }}>
                        <div className={`progress-bar-fill ${barColor}`} style={{ width: `${percentUsed}%` }} />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                        <div>
                          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.15rem' }}>Total</div>
                          <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-heading)' }}>${b.totalBudget.toFixed(2)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.15rem' }}>Used</div>
                          <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--warning)' }}>${b.usedBudget.toFixed(2)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.15rem' }}>Remaining</div>
                          <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: percentUsed > 90 ? 'var(--danger)' : 'var(--success)' }}>${remaining.toFixed(2)}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          
          {/* Budget Pagination */}
          {totalBudgetElements > 0 && (
            <div className="pagination" style={{ marginBottom: '2rem' }}>
              <span className="pagination-info">
                {budgetStartIdx}–{budgetEndIdx} of {totalBudgetElements} budgets
              </span>
              <div className="pagination-controls">
                <button 
                  className="pagination-btn" 
                  disabled={currentBudgetPage === 0} 
                  onClick={() => setCurrentBudgetPage(prev => Math.max(0, prev - 1))}
                >
                  ‹
                </button>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', minWidth: '4rem', textAlign: 'center' }}>
                  {currentBudgetPage + 1} / {Math.max(1, totalBudgetPages)}
                </span>
                <button 
                  className="pagination-btn" 
                  disabled={currentBudgetPage >= totalBudgetPages - 1} 
                  onClick={() => setCurrentBudgetPage(prev => Math.min(totalBudgetPages - 1, prev + 1))}
                >
                  ›
                </button>
              </div>
            </div>
          )}

          {/* Billing Logs */}
          <div className="aws-card">
            <div className="aws-card-header">
              <h4>Billing Logs</h4>
            </div>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Team</th>
                    <th>Resource</th>
                    <th>Amount</th>
                    <th>Action</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan="6">
                        <div className="empty-state">
                          <p>No billing logs found.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    logs.map(log => (
                      <tr key={log.id}>
                        <td style={{ color: 'var(--text-muted)' }}>#{log.id}</td>
                        <td>Team {log.teamId}</td>
                        <td style={{ fontWeight: 500 }}>{log.resourceName}</td>
                        <td style={{ fontWeight: 600, color: log.action === 'DEDUCTION' ? 'var(--danger)' : 'var(--success)' }}>
                          {log.action === 'DEDUCTION' ? '-' : '+'}${log.amount.toFixed(2)}
                        </td>
                        <td>
                          <span className="badge badge-info">{log.action}</span>
                        </td>
                        <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            {totalLogElements > 0 && (
              <div className="pagination">
                <span className="pagination-info">
                  {logStartIdx}–{logEndIdx} of {totalLogElements} logs
                </span>
                <div className="pagination-controls">
                  <button 
                    className="pagination-btn" 
                    disabled={currentLogPage === 0} 
                    onClick={() => setCurrentLogPage(prev => Math.max(0, prev - 1))}
                  >
                    ‹
                  </button>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', minWidth: '4rem', textAlign: 'center' }}>
                    {currentLogPage + 1} / {Math.max(1, totalLogPages)}
                  </span>
                  <button 
                    className="pagination-btn" 
                    disabled={currentLogPage >= totalLogPages - 1} 
                    onClick={() => setCurrentLogPage(prev => Math.min(totalLogPages - 1, prev + 1))}
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Chat Drawer */}
      {isChatOpen && activeChatEntity && (
        <ChatDrawer 
          isOpen={isChatOpen} 
          onClose={() => setIsChatOpen(false)} 
          entityType="BUDGET" 
          entityId={activeChatEntity.id} 
          entityName={`${activeChatEntity.name} Budget`} 
        />
      )}
    </div>
  );
}
