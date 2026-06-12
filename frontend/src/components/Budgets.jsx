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

  // Create form state
  const [isCreating, setIsCreating] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [totalBudget, setTotalBudget] = useState(1000);
  
  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatEntity, setActiveChatEntity] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bData, lData] = await Promise.all([
        api.getBudgets(),
        api.getBillingLogs(currentLogPage, 10)
      ]);
      setBudgets(bData);
      setLogs(lData.content !== undefined ? lData.content : lData);
      setTotalLogPages(lData.totalPages || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentLogPage]);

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

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-out forwards' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '10px 0', backgroundColor: 'var(--bg-dark)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#0f172a', margin: 0, lineHeight: '1', display: 'flex', alignItems: 'center' }}>Team Budgets</h3>
        <button className="btn btn-primary" onClick={() => setIsCreating(!isCreating)}>
          {isCreating ? 'Cancel' : '+ New Budget'}
        </button>
      </header>

      {isCreating && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '1.5rem', marginBottom: '1.5rem' }} className="animate-fade-in">
          <h4 style={{ marginBottom: '1.5rem', fontSize: '1rem', color: '#0f172a' }}>Initialize Team Budget</h4>
          <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
            <div className="input-group">
              <label>Team Name</label>
              <input type="text" className="input-field" value={teamName} onChange={e => setTeamName(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>Total Budget ($)</label>
              <input type="number" step="100" className="input-field" value={totalBudget} onChange={e => setTotalBudget(e.target.value)} required />
            </div>
            <div className="col-span-2 flex justify-end mt-2">
              <button type="submit" className="btn btn-primary">Initialize</button>
            </div>
          </form>
        </div>
      )}

      {error ? (
        <div className="badge badge-terminated">{error}</div>
      ) : loading ? (
        <p>Loading budgets...</p>
      ) : (
        <div className="grid grid-cols-3 gap-6 mb-8">
          {budgets.length === 0 ? (
            <div className="col-span-3 text-center" style={{ color: 'var(--text-secondary)' }}>No budgets initialized yet.</div>
          ) : (
            budgets.map(b => {
              const remaining = b.totalBudget - b.usedBudget;
              const percentUsed = Math.min(100, (b.usedBudget / b.totalBudget) * 100);
              return (
                <div key={b.id} style={{ backgroundColor: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '1.25rem', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }} className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <h4 style={{ color: 'var(--primary-color)' }}>{b.teamName} (Team #{b.id})</h4>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }} 
                      onClick={() => { setActiveChatEntity({ id: b.id, name: b.teamName }); setIsChatOpen(true); }}
                    >
                      Discuss
                    </button>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Budget Used</span>
                    <span style={{ fontWeight: 600 }}>${b.usedBudget.toFixed(2)} / ${b.totalBudget.toFixed(2)}</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'rgba(0,0,0,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${percentUsed}%`, height: '100%', background: percentUsed > 90 ? 'var(--danger-color)' : 'var(--success-color)' }}></div>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Remaining:</span>
                    <span style={{ fontSize: '0.85rem', color: percentUsed > 90 ? 'var(--danger-color)' : 'var(--text-primary)' }}>${remaining.toFixed(2)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#0f172a', margin: '2rem 0 1rem 0' }}>Recent Billing Logs</h3>
      <div style={{ backgroundColor: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '6px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
        <table className="data-table" style={{ marginTop: 0 }}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Team ID</th>
              <th>Resource</th>
              <th>Amount</th>
              <th>Action</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>No billing logs found.</td>
              </tr>
            ) : (
              logs.map(log => (
                <tr key={log.id}>
                  <td>#{log.id}</td>
                  <td>Team {log.teamId}</td>
                  <td>{log.resourceName}</td>
                  <td style={{ fontWeight: 500, color: log.action === 'DEDUCTION' ? 'var(--danger-color)' : 'var(--success-color)' }}>
                    {log.action === 'DEDUCTION' ? '-' : '+'}${log.amount.toFixed(2)}
                  </td>
                  <td><span className="badge badge-active" style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>{log.action}</span></td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '2rem' }}>
        <button 
          className="btn btn-secondary" 
          disabled={currentLogPage === 0} 
          onClick={() => setCurrentLogPage(prev => Math.max(0, prev - 1))}
        >
          &larr; Previous
        </button>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Page {currentLogPage + 1} of {Math.max(1, totalLogPages)}
        </span>
        <button 
          className="btn btn-secondary" 
          disabled={currentLogPage >= totalLogPages - 1} 
          onClick={() => setCurrentLogPage(prev => Math.min(totalLogPages - 1, prev + 1))}
        >
          Next &rarr;
        </button>
      </div>
      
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
