import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { AwsLogo, GcpLogo } from './CloudLogos';

export default function OverviewPage({ onNavigate, activities = [] }) {
  const [stats, setStats] = useState({ totalResources: 0, activeResources: 0, totalBudget: 0, usedBudget: 0, awsResources: 0, gcpResources: 0, k8sClusters: 0 });
  const recentActivity = activities.slice(0, 5);
  const [loading, setLoading] = useState(true);
  const username = localStorage.getItem('username') || 'User';

  // DevOps Tools state
  const [teams, setTeams] = useState([]);
  const [devopsTeamId, setDevopsTeamId] = useState('');
  const [devopsProjectName, setDevopsProjectName] = useState('');
  const [devopsStack, setDevopsStack] = useState('java');
  const [devopsProvider, setDevopsProvider] = useState('AWS');
  const [devopsGenerating, setDevopsGenerating] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const [totalResourceData, activeResourceData, budgetData, allResourceData] = await Promise.all([
        api.getResources(0, 1),
        api.getResources(0, 1, 'ACTIVE'),
        api.getBudgets(0, 1000),
        api.getResources(0, 1000)
      ]);

      const budgets = budgetData.content || (Array.isArray(budgetData) ? budgetData : []);

      // Populate teams for DevOps dropdown
      const uniqueTeams = budgets.map(b => ({ id: b.id, teamName: b.teamName }));
      setTeams(uniqueTeams);
      if (uniqueTeams.length > 0 && !devopsTeamId) {
        setDevopsTeamId(String(uniqueTeams[0].id));
      }

      // Compute cloud-provider breakdown from the full resource list
      const allResources = allResourceData.content || [];
      const awsResources = allResources.filter(r => (r.cloudProvider || 'AWS') === 'AWS').length;
      const gcpResources = allResources.filter(r => r.cloudProvider === 'GCP').length;
      const k8sClusters = allResources.filter(r => r.type === 'AWS_EKS_CLUSTER' || r.type === 'GCP_GKE_CLUSTER').length;

      setStats({
        totalResources: totalResourceData.totalElements || 0,
        activeResources: activeResourceData.totalElements || 0,
        totalBudget: budgets.reduce((sum, b) => sum + (b.totalBudget || 0), 0),
        usedBudget: budgets.reduce((sum, b) => sum + (b.usedBudget || 0), 0),
        awsResources,
        gcpResources,
        k8sClusters,
      });
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'BUDGET_CREATED': return 'var(--success)';
      case 'PROVISIONED': return 'var(--accent-blue)';
      case 'TERMINATED': return 'var(--danger)';
      default: return 'var(--text-secondary)';
    }
  };

  const handleGeneratePipeline = async () => {
    if (!devopsTeamId || !devopsProjectName.trim()) {
      alert('Please select a team and enter a project name.');
      return;
    }
    setDevopsGenerating(true);
    try {
      const params = new URLSearchParams({
        teamId: devopsTeamId,
        projectName: devopsProjectName.trim(),
        stack: devopsStack,
        provider: devopsProvider,
      });
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/devops/pipeline?${params}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Failed to generate pipeline');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ci-cd-pipeline.yml';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Error generating pipeline: ' + err.message);
    } finally {
      setDevopsGenerating(false);
    }
  };

  const summaryCards = [
    { label: 'Total Resources', value: stats.totalResources, color: 'var(--accent-blue)' },
    { label: 'Active Resources', value: stats.activeResources, color: 'var(--success)' },
    { label: 'Total Budget', value: `$${stats.totalBudget.toFixed(2)}`, color: 'var(--accent-orange)' },
    { label: 'Budget Used', value: `$${stats.usedBudget.toFixed(2)}`, color: stats.usedBudget > stats.totalBudget * 0.9 ? 'var(--danger)' : 'var(--warning)' },
  ];

  return (
    <div className="animate-fade-in">
      {/* Welcome */}
      <div className="page-header">
        <div>
          <h2>Welcome back, {username}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Here's an overview of your cloud infrastructure
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {summaryCards.map((card, i) => (
          <div key={i} className="aws-card" style={{ cursor: 'default' }}>
            <div className="aws-card-body">
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.4rem' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: card.color }}>
                {loading ? '—' : card.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Cloud Provider Breakdown */}
      <div className="aws-card" style={{ marginBottom: '1.5rem' }}>
        <div className="aws-card-header">
          <h4>Cloud Provider Breakdown</h4>
        </div>
        <div className="aws-card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <AwsLogo size={26} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>AWS</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-orange)' }}>
                {loading ? '—' : `${stats.awsResources} resources`}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <GcpLogo size={26} />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>GCP</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-blue)' }}>
                {loading ? '—' : `${stats.gcpResources} resources`}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '1.5rem' }}>☸️</span>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Kubernetes Clusters</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#818cf8' }}>
                {loading ? '—' : `${stats.k8sClusters} clusters`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions + Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* Quick Actions */}
        <div className="aws-card">
          <div className="aws-card-header">
            <h4>Quick Actions</h4>
          </div>
          <div className="aws-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button className="btn btn-primary" style={{ justifyContent: 'flex-start' }} onClick={() => onNavigate('resources')}>
              Provision a Resource
            </button>
            <button className="btn btn-secondary" style={{ justifyContent: 'flex-start' }} onClick={() => onNavigate('budgets')}>
              Create a Budget
            </button>
            <button className="btn btn-secondary" style={{ justifyContent: 'flex-start' }} onClick={() => onNavigate('activity')}>
              View Activity Feed
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="aws-card">
          <div className="aws-card-header">
            <h4>Recent Activity</h4>
            <button className="btn btn-link btn-sm" onClick={() => onNavigate('activity')}>View all</button>
          </div>
          <div className="aws-card-body" style={{ padding: 0 }}>
            {recentActivity.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                <p>No recent activity</p>
              </div>
            ) : (
              recentActivity.map((activity, idx) => (
                <div key={activity.id || idx} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.6rem 1rem',
                  borderBottom: idx < recentActivity.length - 1 ? '1px solid var(--border-divider)' : 'none',
                }}>
                  <div className="status-dot" style={{ background: getActionColor(activity.action), boxShadow: `0 0 6px ${getActionColor(activity.action)}40` }} />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                      {activity.action?.replace('_', ' ')}
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}> — {activity.resourceName}</span>
                  </div>
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {activity.timestamp ? new Date(activity.timestamp).toLocaleTimeString() : ''}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* DevOps Tools */}
      <div className="aws-card" style={{ marginTop: '1rem' }}>
        <div className="aws-card-header">
          <h4>DevOps Tools: Pipeline Generator</h4>
        </div>
        <div className="aws-card-body">
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Generate a standardized GitHub Actions CI/CD pipeline pre-configured with your company's AWS region and Docker naming conventions.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
            <div className="input-group">
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', display: 'block' }}>Cloud Provider</label>
              <select className="input-field" value={devopsProvider} onChange={e => setDevopsProvider(e.target.value)} style={{ width: '100%' }}>
                <option value="AWS">☁️ AWS</option>
                <option value="GCP">🌐 GCP</option>
              </select>
            </div>
            <div className="input-group">
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', display: 'block' }}>Team</label>
              <select className="input-field" value={devopsTeamId} onChange={e => setDevopsTeamId(e.target.value)} style={{ width: '100%' }}>
                {teams.length === 0 && <option value="" disabled>No teams found</option>}
                {teams.map(t => (
                  <option key={t.id} value={t.id}>{t.teamName} (ID: {t.id})</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', display: 'block' }}>Project Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. payment-service"
                value={devopsProjectName}
                onChange={e => setDevopsProjectName(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <div className="input-group">
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem', display: 'block' }}>Tech Stack</label>
              <select className="input-field" value={devopsStack} onChange={e => setDevopsStack(e.target.value)} style={{ width: '100%' }}>
                <option value="java">Java (Spring Boot + Maven)</option>
                <option value="react">React (Node.js + Vite)</option>
              </select>
            </div>
          </div>
          <button
            className="btn btn-primary"
            onClick={handleGeneratePipeline}
            disabled={devopsGenerating || !devopsProjectName.trim()}
            style={{ width: '100%' }}
          >
            {devopsGenerating ? 'Generating...' : 'Generate GitHub Actions Pipeline'}
          </button>
        </div>
      </div>
    </div>
  );
}
