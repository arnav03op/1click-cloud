import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { isAdmin } from '../auth';
import ChatDrawer from './ChatDrawer';
import { AwsLogo, GcpLogo } from './CloudLogos';

export default function Resources() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  
  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatEntity, setActiveChatEntity] = useState(null);
  
  // Create form state
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('AWS');
  const [type, setType] = useState('AWS_EC2_INSTANCE');
  const [teamId, setTeamId] = useState(1);
  const [costPerHour, setCostPerHour] = useState(0.5);
  const [autoSeed, setAutoSeed] = useState(false);

  // Advanced configuration state
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advancedInstanceType, setAdvancedInstanceType] = useState('t3.micro');
  const [advancedS3Versioning, setAdvancedS3Versioning] = useState(false);
  const [advancedS3BlockPublic, setAdvancedS3BlockPublic] = useState(true);

  // Kubernetes advanced configuration state
  const [k8sVersion, setK8sVersion] = useState('1.30');
  const [k8sNodeCount, setK8sNodeCount] = useState(2);
  const [k8sNodeMachineType, setK8sNodeMachineType] = useState('t3.medium');

  // Terminate state
  const [deleting, setDeleting] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  // Health check state
  const [healthCheckLoading, setHealthCheckLoading] = useState(null);
  const [healthCheckResult, setHealthCheckResult] = useState(null);

  // Terraform export state
  const [terraformLoading, setTerraformLoading] = useState(null);
  const [terraformData, setTerraformData] = useState(null);
  const [copied, setCopied] = useState(false);

  // Team dropdown state
  const [availableTeams, setAvailableTeams] = useState([]);

  // Chaos Engineering state
  const [chaosLoading, setChaosLoading] = useState(null);
  const [recoverLoading, setRecoverLoading] = useState(null);
  const [confirmChaosId, setConfirmChaosId] = useState(null);

  const pageSize = 10;

  const fetchResources = async () => {
    try {
      setLoading(true);
      const data = await api.getResources(currentPage, pageSize);
      setResources(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeams = async () => {
    try {
      const data = await api.getBudgets(0, 100);
      const teams = data.content || data || [];
      setAvailableTeams(teams);
      if (teams.length > 0 && !teamId) {
        setTeamId(teams[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch teams:', err);
    }
  };

  useEffect(() => {
    fetchResources();
  }, [currentPage]);

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = { name, type, teamId: Number(teamId), costPerHour: Number(costPerHour), autoSeed };
      if (showAdvanced && type === 'AWS_EC2_INSTANCE') {
        payload.configurations = { instanceType: advancedInstanceType };
      }
      if (showAdvanced && type === 'AWS_S3_BUCKET') {
        payload.configurations = {
          enableVersioning: String(advancedS3Versioning),
          blockPublicAccess: String(advancedS3BlockPublic),
        };
      }
      if (type === 'AWS_EKS_CLUSTER' || type === 'GCP_GKE_CLUSTER') {
        payload.configurations = {
          kubernetesVersion: k8sVersion,
          nodeCount: String(k8sNodeCount),
          nodeMachineType: k8sNodeMachineType,
        };
      }
      await api.createResource(payload);
      setIsCreating(false);
      setName('');
      setAutoSeed(false);
      setShowAdvanced(false);
      setAdvancedInstanceType('t3.micro');
      setAdvancedS3Versioning(false);
      setAdvancedS3BlockPublic(true);
      fetchResources();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    setDeleting(id);
    setDeleteError('');
    try {
      await api.deleteResource(id);
      setConfirmDeleteId(null);
      fetchResources();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const handleHealthCheck = async (id) => {
    setHealthCheckLoading(id);
    setHealthCheckResult(null);
    try {
      const result = await api.checkResourceHealth(id);
      setHealthCheckResult(result);
    } catch (err) {
      setHealthCheckResult({ healthy: false, message: err.message, checks: [] });
    } finally {
      setHealthCheckLoading(null);
    }
  };

  const handleTerraform = async (id) => {
    setTerraformLoading(id);
    setTerraformData(null);
    setCopied(false);
    try {
      const data = await api.getTerraform(id);
      setTerraformData(data);
    } catch (err) {
      alert('Failed to generate Terraform: ' + err.message);
    } finally {
      setTerraformLoading(null);
    }
  };

  const handleChaosAttack = async (id) => {
    setChaosLoading(id);
    setConfirmChaosId(null);
    try {
      await api.simulateOutage(id);
      fetchResources();
    } catch (err) {
      alert('Chaos test failed: ' + err.message);
    } finally {
      setChaosLoading(null);
    }
  };

  const handleRecover = async (id) => {
    setRecoverLoading(id);
    try {
      await api.recoverResource(id);
      fetchResources();
    } catch (err) {
      alert('Recovery failed: ' + err.message);
    } finally {
      setRecoverLoading(null);
    }
  };

  const handleCopyTerraform = () => {
    if (terraformData?.code) {
      navigator.clipboard.writeText(terraformData.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadTerraform = () => {
    if (terraformData?.code) {
      const blob = new Blob([terraformData.code], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = terraformData.filename || 'main.tf';
      a.click();
      URL.revokeObjectURL(url);
    }
  };


  const resourceCosts = {
    // AWS
    'AWS_EC2_INSTANCE': 0.50,
    'AWS_S3_BUCKET': 0.05,
    'AWS_DYNAMODB_TABLE': 1.20,
    'AWS_SQS_QUEUE': 0.60,
    'AWS_SNS_TOPIC': 0.10,
    'AWS_EKS_CLUSTER': 5.00,
    // GCP
    'GCP_COMPUTE_INSTANCE': 0.45,
    'GCP_CLOUD_STORAGE': 0.04,
    'GCP_PUBSUB_TOPIC': 0.08,
    'GCP_FIRESTORE_DB': 1.00,
    'GCP_GKE_CLUSTER': 4.50,
  };

  const handleTypeChange = (e) => {
    const selectedType = e.target.value;
    setType(selectedType);
    setCostPerHour(resourceCosts[selectedType] || 0.50);
  };

  const handleProviderChange = (e) => {
    const selectedProvider = e.target.value;
    setProvider(selectedProvider);
    // Reset type + cost to the first option of the newly selected provider
    const defaultType = selectedProvider === 'GCP' ? 'GCP_COMPUTE_INSTANCE' : 'AWS_EC2_INSTANCE';
    setType(defaultType);
    setCostPerHour(resourceCosts[defaultType] || 0.50);
    setShowAdvanced(false);
    setAutoSeed(false);
  };

  const startIdx = currentPage * pageSize + 1;
  const endIdx = Math.min((currentPage + 1) * pageSize, totalElements);
  const resourceToDelete = resources.find(r => r.id === confirmDeleteId);

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <h2>Cloud Resources</h2>
        <button className="btn btn-primary btn-shimmer" onClick={() => setIsCreating(!isCreating)}>
          {isCreating ? 'Cancel' : '+ Create resource'}
        </button>
      </div>

      {/* Create Form */}
      {isCreating && (
        <div className="aws-card animate-fade-in" style={{ marginBottom: '1.5rem' }}>
          <div className="aws-card-header">
            <h4>Provision New Resource</h4>
          </div>
          <div className="aws-card-body">
            <form onSubmit={handleCreate} className="form-grid">
              <div className="input-group">
                <label>Resource Name</label>
                <input type="text" className="input-field" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. my-web-server" required />
              </div>
              <div className="input-group">
                <label>Cloud Provider</label>
                <select className="input-field" value={provider} onChange={handleProviderChange}>
                  <option value="AWS">☁️ Amazon Web Services (AWS)</option>
                  <option value="GCP">🌐 Google Cloud Platform (GCP)</option>
                </select>
              </div>
              <div className="input-group">
                <label>Type</label>
                <select className="input-field" value={type} onChange={handleTypeChange}>
                  {provider === 'AWS' ? (
                    <>
                      <optgroup label="Compute & Containers">
                        <option value="AWS_EC2_INSTANCE">AWS EC2 Instance</option>
                        <option value="AWS_EKS_CLUSTER">AWS EKS Kubernetes Cluster</option>
                      </optgroup>
                      <optgroup label="Data & Messaging">
                        <option value="AWS_S3_BUCKET">AWS S3 Bucket</option>
                        <option value="AWS_DYNAMODB_TABLE">AWS DynamoDB Table</option>
                        <option value="AWS_SQS_QUEUE">AWS SQS Queue</option>
                        <option value="AWS_SNS_TOPIC">AWS SNS Topic</option>
                      </optgroup>
                    </>
                  ) : (
                    <>
                      <optgroup label="GCP — Compute & Containers">
                        <option value="GCP_COMPUTE_INSTANCE">GCP Compute Engine Instance</option>
                        <option value="GCP_GKE_CLUSTER">GCP GKE Kubernetes Cluster</option>
                      </optgroup>
                      <optgroup label="GCP — Data & Messaging">
                        <option value="GCP_CLOUD_STORAGE">GCP Cloud Storage Bucket</option>
                        <option value="GCP_PUBSUB_TOPIC">GCP Pub/Sub Topic</option>
                        <option value="GCP_FIRESTORE_DB">GCP Firestore Database</option>
                      </optgroup>
                    </>
                  )}
                </select>
              </div>
              <div className="input-group">
                <label>Team</label>
                <select className="input-field" value={teamId} onChange={e => setTeamId(e.target.value)} required>
                  {availableTeams.length === 0 && (
                    <option value="" disabled>No teams found — create a budget first</option>
                  )}
                  {availableTeams.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.teamName} (ID: {t.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label>Cost Per Hour ($)</label>
                <input type="number" step="0.01" className="input-field" value={costPerHour} onChange={e => setCostPerHour(e.target.value)} required />
              </div>
              {(type === 'AWS_S3_BUCKET' || type === 'GCP_CLOUD_STORAGE') && (
                <div className="input-group" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingTop: '0.25rem' }}>
                  <input
                    type="checkbox"
                    id="autoSeedCheckbox"
                    checked={autoSeed} 
                    onChange={e => setAutoSeed(e.target.checked)} 
                    style={{ width: '18px', height: '18px', accentColor: 'var(--accent-blue)', cursor: 'pointer' }}
                  />
                  <label htmlFor="autoSeedCheckbox" style={{ cursor: 'pointer', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    🗂️ Auto-Seed with Mock Test Data <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(uploads sample JSON/CSV files)</span>
                  </label>
                </div>
              )}

              {/* Advanced Configuration Toggle */}
              <div className="input-group" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingTop: '0.25rem' }}>
                <input 
                  type="checkbox" 
                  id="advancedConfigCheckbox"
                  checked={showAdvanced} 
                  onChange={e => setShowAdvanced(e.target.checked)} 
                  style={{ width: '18px', height: '18px', accentColor: 'var(--accent-blue)', cursor: 'pointer' }}
                />
                <label htmlFor="advancedConfigCheckbox" style={{ cursor: 'pointer', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  ⚙️ Show Advanced Configuration
                </label>
              </div>

              {/* Advanced Config Panel - EC2 Instance Type */}
              {showAdvanced && type === 'AWS_EC2_INSTANCE' && (
                <div style={{ 
                  background: 'rgba(83, 159, 229, 0.08)', 
                  border: '1px solid rgba(83, 159, 229, 0.25)', 
                  borderRadius: 'var(--radius-md)', 
                  padding: '1rem', 
                  marginTop: '0.5rem'
                }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', marginBottom: '0.75rem', fontWeight: 600 }}>
                    EC2 Advanced Settings
                  </p>
                  <div className="input-group">
                    <label>Instance Size</label>
                    <select className="input-field" value={advancedInstanceType} onChange={e => setAdvancedInstanceType(e.target.value)}>
                      <option value="t3.micro">t3.micro — Free Tier (1 vCPU, 1 GB RAM)</option>
                      <option value="t3.small">t3.small — Low Compute (2 vCPU, 2 GB RAM)</option>
                      <option value="t3.medium">t3.medium — Standard (2 vCPU, 4 GB RAM)</option>
                    </select>
                  </div>
                </div>
              )}

              {showAdvanced && type !== 'AWS_EC2_INSTANCE' && type !== 'AWS_S3_BUCKET' && (
                <div style={{ 
                  background: 'rgba(255, 255, 255, 0.04)', 
                  border: '1px dashed var(--border-color)', 
                  borderRadius: 'var(--radius-md)', 
                  padding: '1rem', 
                  marginTop: '0.5rem',
                  textAlign: 'center'
                }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Advanced configuration for {type.replace('AWS_', '').replace(/_/g, ' ')} coming soon.
                  </p>
                </div>
              )}

              {/* Advanced Config Panel - S3 Bucket */}
              {showAdvanced && type === 'AWS_S3_BUCKET' && (
                <div style={{ 
                  background: 'rgba(236, 114, 17, 0.08)', 
                  border: '1px solid rgba(236, 114, 17, 0.25)', 
                  borderRadius: 'var(--radius-md)', 
                  padding: '1rem', 
                  marginTop: '0.5rem'
                }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--accent-orange, #ec7211)', marginBottom: '0.75rem', fontWeight: 600 }}>
                    S3 Bucket Advanced Settings
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <input 
                      type="checkbox" 
                      id="s3VersioningCheckbox"
                      checked={advancedS3Versioning} 
                      onChange={e => setAdvancedS3Versioning(e.target.checked)} 
                      style={{ width: '18px', height: '18px', accentColor: 'var(--accent-blue)', cursor: 'pointer' }}
                    />
                    <label htmlFor="s3VersioningCheckbox" style={{ cursor: 'pointer', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      📦 Enable Versioning <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(keeps backups of overwritten/deleted files)</span>
                    </label>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <input 
                      type="checkbox" 
                      id="s3BlockPublicCheckbox"
                      checked={advancedS3BlockPublic} 
                      onChange={e => setAdvancedS3BlockPublic(e.target.checked)} 
                      style={{ width: '18px', height: '18px', accentColor: 'var(--accent-blue)', cursor: 'pointer' }}
                    />
                    <label htmlFor="s3BlockPublicCheckbox" style={{ cursor: 'pointer', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      🔒 Block Public Access <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(prevents public internet access — recommended)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Config Panel - Kubernetes Cluster (EKS / GKE) */}
              {(type === 'AWS_EKS_CLUSTER' || type === 'GCP_GKE_CLUSTER') && (
                <div style={{
                  background: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  marginTop: '0.5rem'
                }}>
                  <p style={{ fontSize: '0.75rem', color: '#818cf8', marginBottom: '0.75rem', fontWeight: 600 }}>
                    ☸️ Kubernetes Cluster Settings ({type === 'GCP_GKE_CLUSTER' ? 'GKE' : 'EKS'})
                  </p>
                  <div className="input-group">
                    <label>Kubernetes Version</label>
                    <select className="input-field" value={k8sVersion} onChange={e => setK8sVersion(e.target.value)}>
                      <option value="1.30">1.30</option>
                      <option value="1.29">1.29</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Node Count</label>
                    <input type="number" min="1" max="10" className="input-field" value={k8sNodeCount} onChange={e => setK8sNodeCount(e.target.value)} />
                  </div>
                  <div className="input-group">
                    <label>Node Machine Type</label>
                    <select className="input-field" value={k8sNodeMachineType} onChange={e => setK8sNodeMachineType(e.target.value)}>
                      {type === 'GCP_GKE_CLUSTER' ? (
                        <>
                          <option value="e2-medium">e2-medium</option>
                          <option value="e2-standard-2">e2-standard-2</option>
                        </>
                      ) : (
                        <>
                          <option value="t3.medium">t3.medium</option>
                          <option value="t3.large">t3.large</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>
              )}

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreating(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Provision</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resource Table */}
      {error ? (
        <div className="badge badge-terminated" style={{ padding: '0.75rem 1rem', fontSize: '0.875rem' }}>{error}</div>
      ) : loading ? (
        <div className="empty-state">
          <p style={{ animation: 'pulse 1.5s infinite' }}>Loading resources...</p>
        </div>
      ) : (
        <div className="aws-card">
          <div className="aws-card-header">
            <h4>Resources ({totalElements})</h4>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Team</th>
                  <th>Cost/Hr</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resources.length === 0 ? (
                  <tr>
                    <td colSpan="7">
                      <div className="empty-state">

                        <p>No resources provisioned yet. Click "Create resource" to get started.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  resources.map(r => (
                    <tr key={r.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
                      <td style={{ fontWeight: 600, color: 'var(--accent-blue)' }}>{r.name}</td>
                      <td style={{ fontSize: '0.75rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                          title={r.cloudProvider === 'GCP' ? 'Google Cloud Platform' : 'Amazon Web Services'}>
                          {r.cloudProvider === 'GCP' ? <GcpLogo size={16} /> : <AwsLogo size={16} />}
                          {r.type}
                        </span>
                      </td>
                      <td>Team {r.teamId}</td>
                      <td>${r.costPerHour.toFixed(2)}</td>
                      <td>
                        <span className={`badge ${r.status === 'ACTIVE' ? 'badge-active' : r.status === 'OUTAGE_SIMULATED' ? 'badge-warning' : 'badge-terminated'}`}
                          style={r.status === 'OUTAGE_SIMULATED' ? { background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)' } : {}}
                        >
                          {r.status === 'OUTAGE_SIMULATED' ? 'OUTAGE' : r.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {r.status === 'ACTIVE' && (
                            <button 
                              className="btn btn-sm"
                              style={isAdmin() 
                                ? { background: 'var(--danger)', color: 'white', border: '1px solid var(--danger)' }
                                : { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-color)', cursor: 'not-allowed', opacity: 0.5 }
                              }
                              onClick={() => isAdmin() && setConfirmDeleteId(r.id)}
                              disabled={deleting === r.id}
                              title={isAdmin() ? 'Terminate this resource' : 'Admin access required to terminate resources'}
                            >
                              {deleting === r.id ? 'Terminating...' : 'Terminate'}
                            </button>
                          )}
                          <button 
                            className="btn-chat-ai"
                            onClick={() => { setActiveChatEntity({ id: r.id, name: r.name }); setIsChatOpen(true); }}
                            title="Discuss Resource with AI"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                              <circle cx="9" cy="10" r="1.5" fill="currentColor"></circle>
                              <circle cx="15" cy="10" r="1.5" fill="currentColor"></circle>
                            </svg>
                          </button>
                          {r.status === 'ACTIVE' && (
                            <button 
                              className="btn btn-sm"
                              style={{ background: 'var(--accent-blue)', color: 'white', border: '1px solid var(--accent-blue)' }}
                              onClick={() => handleHealthCheck(r.id)}
                              disabled={healthCheckLoading === r.id}
                              title="Run live infrastructure health check"
                            >
                              {healthCheckLoading === r.id ? '⏳ Checking...' : '🔍 Health'}
                            </button>
                          )}
                          <button
                            className="btn btn-sm"
                            style={{ background: '#6366f1', color: 'white', border: '1px solid #6366f1', fontFamily: 'monospace' }}
                            onClick={() => handleTerraform(r.id)}
                            disabled={terraformLoading === r.id}
                            title="Export as Terraform HCL"
                          >
                            {terraformLoading === r.id ? '⏳...' : '{ } TF'}
                          </button>
                          {r.status === 'ACTIVE' && (r.type === 'AWS_EC2_INSTANCE' || r.type === 'GCP_COMPUTE_INSTANCE') && (
                            <button
                              className="btn btn-sm"
                              style={isAdmin()
                                ? { background: '#8b5cf6', color: 'white', border: '1px solid #8b5cf6' }
                                : { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-color)', cursor: 'not-allowed', opacity: 0.5 }
                              }
                              onClick={() => isAdmin() && setConfirmChaosId(r.id)}
                              disabled={chaosLoading === r.id}
                              title={isAdmin() ? 'Simulate an unexpected server outage (Chaos Engineering)' : 'Admin access required'}
                            >
                              {chaosLoading === r.id ? 'Stopping...' : 'Fault Test'}
                            </button>
                          )}
                          {r.status === 'OUTAGE_SIMULATED' && (
                            <button
                              className="btn btn-sm"
                              style={isAdmin()
                                ? { background: '#10b981', color: 'white', border: '1px solid #10b981' }
                                : { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-color)', cursor: 'not-allowed', opacity: 0.5 }
                              }
                              onClick={() => isAdmin() && handleRecover(r.id)}
                              disabled={recoverLoading === r.id}
                              title={isAdmin() ? 'Restore instance to ACTIVE state' : 'Admin access required'}
                            >
                              {recoverLoading === r.id ? 'Starting...' : 'Recover'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          {totalElements > 0 && (
            <div className="pagination">
              <span className="pagination-info">
                {startIdx}–{endIdx} of {totalElements} resources
              </span>
              <div className="pagination-controls">
                <button 
                  className="pagination-btn"
                  onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                >
                  ‹
                </button>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', minWidth: '4rem', textAlign: 'center' }}>
                  {currentPage + 1} / {Math.max(1, totalPages)}
                </span>
                <button 
                  className="pagination-btn"
                  onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
                  disabled={currentPage >= totalPages - 1}
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── In-App Confirm Delete Modal ── */}
      {confirmDeleteId && resourceToDelete && (
        <div 
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', 
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 300,
            animation: 'fadeIn 0.15s ease-out'
          }}
          onClick={() => { if (!deleting) setConfirmDeleteId(null); }}
        >
          <div 
            className="aws-card" 
            style={{ maxWidth: '440px', width: '90%', animation: 'fadeIn 0.2s ease-out' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="aws-card-header">
              <h4 style={{ color: 'var(--danger)' }}>Terminate Resource</h4>
            </div>
            <div className="aws-card-body">
              <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                Are you sure you want to terminate <strong style={{ color: 'var(--accent-blue)' }}>{resourceToDelete.name}</strong>?
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginBottom: '1.25rem' }}>
                This will destroy the resource in AWS. This action cannot be undone.
              </p>
              {deleteError && (
                <div className="auth-badge auth-badge-error" style={{ marginBottom: '1rem', justifyContent: 'flex-start' }}>
                  {deleteError}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => { setConfirmDeleteId(null); setDeleteError(''); }}
                  disabled={!!deleting}
                >
                  Cancel
                </button>
                <button 
                  className="btn btn-danger" 
                  onClick={() => handleDelete(confirmDeleteId)}
                  disabled={!!deleting}
                  style={deleting ? {} : { background: 'var(--danger)', color: 'white', borderColor: 'var(--danger)' }}
                >
                  {deleting ? 'Terminating...' : 'Yes, terminate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Health Check Results Modal ── */}
      {healthCheckResult && (
        <div 
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', 
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 300,
            animation: 'fadeIn 0.15s ease-out'
          }}
          onClick={() => setHealthCheckResult(null)}
        >
          <div 
            className="aws-card" 
            style={{ maxWidth: '520px', width: '90%', animation: 'fadeIn 0.2s ease-out' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="aws-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ color: healthCheckResult.healthy ? '#22c55e' : 'var(--danger)' }}>
                {healthCheckResult.healthy ? '✅ Infrastructure Healthy' : '❌ Health Check Failed'}
              </h4>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {healthCheckResult.durationMs}ms
              </span>
            </div>
            <div className="aws-card-body">
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                  <strong>{healthCheckResult.resourceName}</strong> ({healthCheckResult.resourceType})
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {healthCheckResult.message}
                </p>
              </div>
              
              {/* Diagnostic Results */}
              {healthCheckResult.checks && healthCheckResult.checks.length > 0 && (
                <div style={{ 
                  background: 'var(--bg-secondary)', borderRadius: '8px', 
                  padding: '0.75rem', fontFamily: 'monospace', fontSize: '0.8125rem'
                }}>
                  {healthCheckResult.checks.map((check, idx) => (
                    <div key={idx} style={{ 
                      display: 'flex', alignItems: 'center', gap: '0.5rem',
                      padding: '0.4rem 0',
                      borderBottom: idx < healthCheckResult.checks.length - 1 ? '1px solid var(--border-color)' : 'none'
                    }}>
                      <span style={{ fontSize: '1rem' }}>
                        {check.status === 'PASS' ? '✅' : check.status === 'SKIP' ? '⏭️' : '❌'}
                      </span>
                      <span style={{ color: 'var(--text-primary)', flex: 1 }}>{check.test}</span>
                      <span style={{ 
                        color: check.status === 'PASS' ? '#22c55e' : check.status === 'SKIP' ? 'var(--text-muted)' : 'var(--danger)',
                        fontWeight: 600, fontSize: '0.75rem'
                      }}>
                        {check.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button className="btn btn-secondary" onClick={() => setHealthCheckResult(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Terraform Export Modal ── */}
      {terraformData && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 300,
            animation: 'fadeIn 0.15s ease-out'
          }}
          onClick={() => setTerraformData(null)}
        >
          <div
            style={{
              width: 'min(720px, 95vw)', maxHeight: '85vh', display: 'flex', flexDirection: 'column',
              background: '#0f172a', borderRadius: '12px', border: '1px solid #334155',
              boxShadow: '0 25px 60px rgba(0,0,0,0.6)', animation: 'fadeIn 0.2s ease-out'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '1rem 1.25rem', borderBottom: '1px solid #1e293b'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ fontSize: '1rem', fontFamily: 'monospace', color: '#818cf8', fontWeight: 700 }}>{ }</span>
                  <h4 style={{ color: '#f1f5f9', margin: 0, fontSize: '1rem' }}>
                    Terraform Export
                  </h4>
                  <span style={{
                    background: '#6366f1', color: 'white', borderRadius: '4px',
                    padding: '1px 8px', fontSize: '0.7rem', fontWeight: 600
                  }}>HCL</span>
                </div>
                <p style={{ color: '#64748b', fontSize: '0.75rem', margin: '3px 0 0' }}>
                  {terraformData.resourceName} · {terraformData.resourceType} · {terraformData.filename}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="btn btn-sm"
                  style={{ background: copied ? '#22c55e' : '#1e293b', color: copied ? 'white' : '#94a3b8', border: '1px solid #334155', transition: 'all 0.2s' }}
                  onClick={handleCopyTerraform}
                >
                  {copied ? '✅ Copied!' : '📋 Copy'}
                </button>
                <button
                  className="btn btn-sm"
                  style={{ background: '#6366f1', color: 'white', border: '1px solid #6366f1' }}
                  onClick={handleDownloadTerraform}
                >
                  ⬇ Download .tf
                </button>
                <button
                  className="btn btn-sm"
                  style={{ background: 'transparent', color: '#64748b', border: '1px solid #334155' }}
                  onClick={() => setTerraformData(null)}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Code Body */}
            <div style={{ overflow: 'auto', flex: 1, padding: '1rem' }}>
              <pre style={{
                margin: 0, padding: '1rem', background: '#020617', borderRadius: '8px',
                border: '1px solid #1e293b', color: '#e2e8f0',
                fontFamily: '"Fira Code", "Cascadia Code", "JetBrains Mono", monospace',
                fontSize: '0.8125rem', lineHeight: '1.7', whiteSpace: 'pre', overflowX: 'auto'
              }}>
                {terraformData.code?.split('\n').map((line, i) => {
                  // Basic syntax highlighting
                  let color = '#e2e8f0';
                  if (line.trim().startsWith('#')) color = '#64748b';
                  else if (line.includes('"aws_') || line.includes('"hashicorp/')) color = '#34d399';
                  else if (line.trim().startsWith('resource') || line.trim().startsWith('provider') || line.trim().startsWith('terraform') || line.trim().startsWith('output')) color = '#818cf8';
                  else if (line.includes(' = "') || line.includes('= "')) color = '#fbbf24';
                  else if (line.trim().startsWith('}') || line.trim() === '{') color = '#94a3b8';

                  return (
                    <span key={i} style={{ display: 'block', color }}>
                      {line || '\u00a0'}
                    </span>
                  );
                })}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ── Chaos Engineering Confirm Modal ── */}
      {confirmChaosId && (() => {
        const chaosResource = resources.find(r => r.id === confirmChaosId);
        return chaosResource ? (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
              display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 300,
              animation: 'fadeIn 0.15s ease-out'
            }}
            onClick={() => { if (!chaosLoading) setConfirmChaosId(null); }}
          >
            <div
              className="aws-card"
              style={{ maxWidth: '440px', width: '90%', animation: 'fadeIn 0.2s ease-out' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="aws-card-header">
                <h4 style={{ color: '#8b5cf6' }}>Chaos Engineering: Fault Test</h4>
              </div>
              <div className="aws-card-body">
                <p style={{ color: 'var(--text-primary)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                  Simulate an outage on <strong style={{ color: 'var(--accent-blue)' }}>{chaosResource.name}</strong>?
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginBottom: '1.25rem' }}>
                  This will safely stop the {chaosResource.type === 'GCP_COMPUTE_INSTANCE' ? 'Compute Engine instance in GCP' : 'EC2 instance in AWS'} to simulate a server crash. No data will be lost and you can recover the instance at any time.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setConfirmChaosId(null)}
                    disabled={!!chaosLoading}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn"
                    onClick={() => handleChaosAttack(confirmChaosId)}
                    disabled={!!chaosLoading}
                    style={{ background: '#8b5cf6', color: 'white', borderColor: '#8b5cf6' }}
                  >
                    {chaosLoading ? 'Simulating...' : 'Simulate Outage'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null;
      })()}

      {/* Chat Drawer */}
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
