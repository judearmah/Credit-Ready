const API_BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'creditready_token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setAuthToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err && err.error) message = err.error;
    } catch {
      // ignore non-json error body
    }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

export const api = {
  // Auth
  register: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request('/api/auth/logout', {
      method: 'POST',
    }),
  me: () => request('/api/auth/me'),
  updateAccount: (payload) =>
    request('/api/auth/account', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload) =>
    request('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Dashboard & Profile
  getDashboard: () => request('/api/dashboard'),
  updateProfile: (profile) =>
    request('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),
  submitVerification: (payload) =>
    request('/api/verification/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  uploadVerificationDocument: (payload) =>
    request('/api/verification/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteVerificationDocument: (id) =>
    request(`/api/verification/documents/${id}`, {
      method: 'DELETE',
    }),

  // Records CRUD
  createRecord: (record) =>
    request('/api/records', {
      method: 'POST',
      body: JSON.stringify(record),
    }),
  updateRecord: (id, record) =>
    request(`/api/records/${id}`, {
      method: 'PUT',
      body: JSON.stringify(record),
    }),
  deleteRecord: (id) =>
    request(`/api/records/${id}`, {
      method: 'DELETE',
    }),



  // Admin Verification
  adminGetBusinesses: () => request('/api/admin/businesses'),
  adminReviewBusiness: (profileId, payload) =>
    request(`/api/admin/businesses/${profileId}/review`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminDeleteBusiness: (profileId) =>
    request(`/api/admin/businesses/${profileId}`, {
      method: 'DELETE',
    }),
  adminGetBusinessDocuments: (profileId) =>
    request(`/api/admin/businesses/${profileId}/documents`),
  adminReviewDocument: (docId, payload) =>
    request(`/api/admin/documents/${docId}/review`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export function formatCurrency(amount, currency = 'GHS') {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatCurrencyExact(amount, currency = 'GHS') {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}
