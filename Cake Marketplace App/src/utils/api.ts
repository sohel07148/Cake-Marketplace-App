import { projectId, publicAnonKey } from './supabase/info'

const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-23ea737d`

interface FetchOptions extends RequestInit {
  token?: string
}

async function apiFetch(endpoint: string, options: FetchOptions = {}) {
  const { token, ...fetchOptions } = options
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token || publicAnonKey}`,
    ...options.headers,
  }
  
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
  })
  
  const data = await response.json()
  
  if (!response.ok) {
    throw new Error(data.error || 'An error occurred')
  }
  
  return data
}

export const api = {
  // Auth
  signup: (email: string, password: string, name: string, role: string) =>
    apiFetch('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, role }),
    }),
  
  login: (email: string, password: string) =>
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  
  getUser: (token: string) =>
    apiFetch('/auth/user', { token }),
  
  logout: (token: string) =>
    apiFetch('/auth/logout', {
      method: 'POST',
      token,
    }),
  
  // Cakes
  getCakes: () => apiFetch('/cakes'),
  
  getCake: (id: string) => apiFetch(`/cakes/${id}`),
  
  createCake: (token: string, cake: any) =>
    apiFetch('/cakes', {
      method: 'POST',
      token,
      body: JSON.stringify(cake),
    }),
  
  updateCake: (token: string, id: string, cake: any) =>
    apiFetch(`/cakes/${id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(cake),
    }),
  
  deleteCake: (token: string, id: string) =>
    apiFetch(`/cakes/${id}`, {
      method: 'DELETE',
      token,
    }),
  
  getSellerCakes: (token: string) =>
    apiFetch('/seller/cakes', { token }),
  
  // Orders
  createOrder: (token: string, order: any) =>
    apiFetch('/orders', {
      method: 'POST',
      token,
      body: JSON.stringify(order),
    }),
  
  getOrders: (token: string) =>
    apiFetch('/orders', { token }),
  
  updateOrderStatus: (token: string, id: string, status: string) =>
    apiFetch(`/orders/${id}/status`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ status }),
    }),
  
  // Admin
  getUsers: (token: string) =>
    apiFetch('/admin/users', { token }),
  
  updateUserRole: (token: string, userId: string, role: string) =>
    apiFetch(`/admin/users/${userId}/role`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ role }),
    }),
}
