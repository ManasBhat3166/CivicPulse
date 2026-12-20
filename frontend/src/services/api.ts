import axios from 'axios'
import type { Analytics, Constituency, Grievance, GrievanceInput, GrievancePage, Session, Status, User } from '../types'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})
let token: string | null = sessionStorage.getItem('civicpulse.token')
let onUnauthorized: (() => void) | null = null

export function setApiToken(value: string | null) { token = value }
export function setUnauthorizedHandler(handler: (() => void) | null) { onUnauthorized = handler }

api.interceptors.request.use(config => {
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use(response => response, error => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && !error.config?.url?.endsWith('/auth/login') && token && error.config?.headers?.Authorization === `Bearer ${token}`) {
    onUnauthorized?.()
  }
  return Promise.reject(error)
})

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data
    if (Array.isArray(body?.errors) && body.errors.length) return body.errors.map((e: { field: string; message: string }) => `${e.field.split('.').pop()}: ${e.message}`).join('; ')
    if (typeof body?.detail === 'string') return body.detail
    if (!error.response) return 'Cannot reach the server. Check your connection and retry.'
  }
  return 'Something went wrong. Please retry.'
}

export const authApi = {
  login: async (email: string, password: string) => (await api.post<Session>('/auth/login', { email, password })).data,
  me: async (signal?: AbortSignal) => (await api.get<User>('/auth/me', { signal })).data,
}
export const constituencyApi = {
  get: async (signal?: AbortSignal) => (await api.get<Constituency>('/constituency', { signal })).data,
  analytics: async (ward_id: number | undefined, signal?: AbortSignal) =>
    (await api.get<Analytics>('/analytics', { params: { ward_id }, signal })).data,
}
export const grievanceApi = {
  list: async (params: { search?: string; ward_id?: number; status?: Status; page: number; limit: number }, signal?: AbortSignal) =>
    (await api.get<GrievancePage>('/grievances', { params, signal })).data,
  create: async (payload: GrievanceInput) => {
    const response = await api.post<Grievance>('/grievances', payload)
    return { grievance: response.data, replayed: response.status === 200 }
  },
  update: async (id: number, status: Status) => (await api.patch<Grievance>(`/grievances/${id}/status`, { status })).data,
}
export default api
