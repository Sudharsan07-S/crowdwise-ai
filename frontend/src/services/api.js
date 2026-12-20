const API_BASE = (import.meta.env.VITE_API_URL || 'https://crowdwise-ai.onrender.com/api').replace(/\/$/, '')

const TOKEN_KEY = 'crowdwise_jwt_token'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    // Ignore storage access errors
  }
}

async function request(path, options = {}) {
  const token = getStoredToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new Error('Cannot connect to Render backend. Check API URL and CORS settings.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`)
  }
  return data
}

export const authApi = {
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),
}
export const eventsApi = {
  list: () => request('/events'),
  get: (id) => request(`/events/${id}`),
  create: (payload) => request('/events', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
}

export const zonesApi = {
  listByEvent: (eventId) => request(`/zones/event/${eventId}`),
  create: (payload) => request('/zones', { method: 'POST', body: JSON.stringify(payload) }),
}

export const queuesApi = {
  listByEvent: (eventId) => request(`/queues/event/${eventId}`),
  create: (payload) => request('/queues', { method: 'POST', body: JSON.stringify(payload) }),
  bulkUpload: (payload) =>
    request('/queues/bulk', { method: 'POST', body: JSON.stringify(payload) }),
  listCheckins: (eventId) => request(`/queues/checkins/${eventId}`),
  submitCheckin: (payload) =>
    request('/queues/checkin', { method: 'POST', body: JSON.stringify(payload) }),
}

export const predictionsApi = {
  forecast: (payload) =>
    request('/predictions/forecast', { method: 'POST', body: JSON.stringify(payload) }),
  listByEvent: (eventId) => request(`/predictions/event/${eventId}`),
  retrain: () => request('/predictions/retrain', { method: 'POST' }),
}

export const storageApi = {
  exportSnapshot: (eventId) => request(`/storage/snapshot/${eventId}`, { method: 'POST' }),
}

export const systemApi = {
  health: () => request('/health'),
  adminOverview: () => request('/admin/overview'),
  adminUsers: () => request('/admin/users'),
  updateUserRole: (id, role) =>
    request(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
}
