const API_BASE_URL = 'http://localhost:8080/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const api = {
  // Auth
  login: async (credentials) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    if (!res.ok) throw new Error('Login failed');
    return res.json();
  },
  
  register: async (data) => {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Registration failed');
    return res.json(); // Assuming it returns some data or just OK
  },

  // Resources
  getResources: async (page = 0, size = 10, status = null) => {
    let url = `${API_BASE_URL}/resources?page=${page}&size=${size}&sort=createdAt,desc`;
    if (status) url += `&status=${status}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch resources');
    return await res.json();
  },

  createResource: async (resourceData) => {
    const res = await fetch(`${API_BASE_URL}/resources`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(resourceData)
    });
    if (!res.ok) throw new Error('Failed to create resource');
    return res.json();
  },

  deleteResource: async (id) => {
    const res = await fetch(`${API_BASE_URL}/resources/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to delete resource');
  },

  checkResourceHealth: async (id) => {
    const res = await fetch(`${API_BASE_URL}/resources/${id}/health`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Health check failed');
    return res.json();
  },

  getTerraform: async (id) => {
    const res = await fetch(`${API_BASE_URL}/resources/${id}/terraform`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to generate Terraform');
    return res.json();
  },

  simulateOutage: async (id) => {
    const res = await fetch(`${API_BASE_URL}/resources/${id}/chaos`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to simulate outage');
    return res.json();
  },

  recoverResource: async (id) => {
    const res = await fetch(`${API_BASE_URL}/resources/${id}/recover`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to recover resource');
    return res.json();
  },

  // Budgets
  getBudgets: async (page = 0, size = 9) => {
    const res = await fetch(`${API_BASE_URL}/budgets?page=${page}&size=${size}&sort=createdAt,desc`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch budgets');
    const data = await res.json();
    return data;
  },

  createBudget: async (budgetData) => {
    const res = await fetch(`${API_BASE_URL}/budgets`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(budgetData)
    });
    if (!res.ok) throw new Error('Failed to create budget');
    return res.json();
  },

  // Billing Logs
  getBillingLogs: async (page = 0, size = 10) => {
    const res = await fetch(`${API_BASE_URL}/billing-logs?page=${page}&size=${size}&sort=createdAt,desc`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch billing logs');
    return await res.json();
  },

  // Chat
  getChatMessages: async (entityType, entityId) => {
    const res = await fetch(`${API_BASE_URL}/notifications/chat/${entityType}/${entityId}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch chat messages');
    return res.json();
  },

  sendChatMessage: async (chatData) => {
    const res = await fetch(`${API_BASE_URL}/notifications/chat`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(chatData)
    });
    if (!res.ok) throw new Error('Failed to send chat message');
    return res.json();
  },

  // Splunk Logs
  getLogs: async () => {
    const res = await fetch(`${API_BASE_URL}/logs`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch audit logs');
    return await res.json();
  }
};
