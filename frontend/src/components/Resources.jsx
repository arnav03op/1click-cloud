import React, { useState, useEffect } from 'react';
import { api } from '../api';
import ChatDrawer from './ChatDrawer';

export default function Resources() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  
  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatEntity, setActiveChatEntity] = useState(null);
  
  // Create form state
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('AWS_EC2_INSTANCE');
  const [teamId, setTeamId] = useState(1);
  const [costPerHour, setCostPerHour] = useState(0.5);

  const fetchResources = async () => {
    try {
      setLoading(true);
      const data = await api.getResources(currentPage, 10);
      setResources(data.content || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, [currentPage]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createResource({ name, type, teamId: Number(teamId), costPerHour: Number(costPerHour) });
      setIsCreating(false);
      setName('');
      fetchResources();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to terminate this resource?')) return;
    try {
      await api.deleteResource(id);
      fetchResources();
    } catch (err) {
      alert(err.message);
    }
  };

  const resourceCosts = {
    'VM': 0.50,
    'STORAGE_BUCKET': 0.05,
    'DATABASE': 1.20,
    'SERVERLESS_FUNCTION': 0.01,
    'KUBERNETES_CLUSTER': 5.00,
    'LOAD_BALANCER': 0.25,
    'CDN': 0.10,
    'CACHE_REDIS': 0.80,
    'MESSAGE_QUEUE': 0.60,
    'DATA_WAREHOUSE': 4.50
  };

  const handleTypeChange = (e) => {
    const selectedType = e.target.value;
    setType(selectedType);
    setCostPerHour(resourceCosts[selectedType] || 0.50);
  };

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-out forwards' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '10px 0', backgroundColor: 'var(--bg-dark)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#0f172a', margin: 0, lineHeight: '1', display: 'flex', alignItems: 'center' }}>Cloud Resources</h3>
        <button className="btn btn-primary" onClick={() => setIsCreating(!isCreating)}>
          {isCreating ? 'Cancel' : '+ Provision Resource'}
        </button>
      </header>

      {isCreating && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '1.5rem', marginBottom: '1.5rem' }} className="animate-fade-in">
          <h4 style={{ marginBottom: '1.5rem', fontSize: '1rem', color: '#0f172a' }}>Provision New Resource</h4>
          <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
            <div className="input-group">
              <label>Resource Name</label>
              <input type="text" className="input-field" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>Type</label>
              <select className="input-field" value={type} onChange={handleTypeChange}>
                <optgroup label="Compute & Containers">
                  <option value="AWS_EC2_INSTANCE">AWS EC2 Instance</option>
                  <option value="AWS_LAMBDA">AWS Lambda Function</option>
                  <option value="AWS_EKS">AWS EKS Cluster</option>
                </optgroup>
                <optgroup label="Networking & Edge">
                  <option value="AWS_ALB">AWS Application Load Balancer</option>
                  <option value="AWS_CLOUDFRONT">AWS CloudFront (CDN)</option>
                </optgroup>
                <optgroup label="Data & Messaging">
                  <option value="AWS_RDS">AWS RDS Database</option>
                  <option value="AWS_S3_BUCKET">AWS S3 Bucket</option>
                  <option value="AWS_DYNAMODB_TABLE">AWS DynamoDB Table</option>
                  <option value="AWS_ELASTICACHE">AWS ElastiCache (Redis)</option>
                  <option value="AWS_AMAZON_MQ">AWS Amazon MQ</option>
                  <option value="AWS_SQS_QUEUE">AWS SQS Queue</option>
                  <option value="AWS_SNS_TOPIC">AWS SNS Topic</option>
                  <option value="AWS_REDSHIFT">AWS Redshift</option>
                </optgroup>
              </select>
            </div>
            <div className="input-group">
              <label>Team ID</label>
              <input type="number" className="input-field" value={teamId} onChange={e => setTeamId(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>Cost Per Hour ($)</label>
              <input type="number" step="0.01" className="input-field" value={costPerHour} onChange={e => setCostPerHour(e.target.value)} required />
            </div>
            <div className="col-span-2 flex justify-end mt-2">
              <button type="submit" className="btn btn-primary">Provision</button>
            </div>
          </form>
        </div>
      )}

      {error ? (
        <div className="badge badge-terminated">{error}</div>
      ) : loading ? (
        <p>Loading resources...</p>
      ) : (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '6px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <table className="data-table" style={{ marginTop: 0 }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Team ID</th>
                <th>Cost/Hr</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {resources.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No resources provisioned yet.</td>
                </tr>
              ) : (
                resources.map(r => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td style={{ fontWeight: 500 }}>{r.name}</td>
                    <td>{r.type}</td>
                    <td>Team {r.teamId}</td>
                    <td>${r.costPerHour.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${r.status === 'ACTIVE' ? 'badge-active' : 'badge-terminated'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      {r.status === 'ACTIVE' && (
                        <button className="btn btn-danger" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }} onClick={() => handleDelete(r.id)}>
                          Terminate
                        </button>
                      )}
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }} 
                        onClick={() => { setActiveChatEntity({ id: r.id, name: r.name }); setIsChatOpen(true); }}
                      >
                        Chat
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1.5rem', backgroundColor: '#f8fafc', borderTop: '1px solid var(--border-color)' }}>
            <button 
              className="btn btn-secondary" 
              style={{ padding: '0.4rem 1rem', opacity: currentPage === 0 ? 0.5 : 1, cursor: currentPage === 0 ? 'not-allowed' : 'pointer' }}
              onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
              disabled={currentPage === 0}
            >
              Previous
            </button>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Page {currentPage + 1} of {Math.max(1, totalPages)}
            </span>
            <button 
              className="btn btn-secondary" 
              style={{ padding: '0.4rem 1rem', opacity: currentPage >= totalPages - 1 ? 0.5 : 1, cursor: currentPage >= totalPages - 1 ? 'not-allowed' : 'pointer' }}
              onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage >= totalPages - 1}
            >
              Next
            </button>
          </div>
        </div>
      )}
      {isChatOpen && activeChatEntity && (
        <ChatDrawer 
          isOpen={isChatOpen} 
          onClose={() => setIsChatOpen(false)} 
          entityType="RESOURCE" 
          entityId={activeChatEntity.id} 
          entityName={activeChatEntity.name} 
        />
      )}
    </div>
  );
}
