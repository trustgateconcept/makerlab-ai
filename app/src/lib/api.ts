/**
 * Client for the Phase-1 API (app/server/index.mjs).
 *
 * Base URL: VITE_API_URL, or '' — in dev, Vite proxies /v1 to the API server
 * (see vite.config.ts), so the SPA talks to its own origin. When no server is
 * reachable, callers fall back to the local demo mode in lib/store.tsx.
 *
 * A network failure throws a plain TypeError (fetch); a server response with
 * an error status throws ApiError. That distinction lets login decide between
 * "server is down, use local demo" and "wrong password, do not sign in".
 */

export type ServerUsage = {
  videosLeft: number
  coachCredits: number
  images: number
  trendSearches: number
  websiteBuilds: number
  minutes: number
  productsLeft: number
}

export type ServerUser = { id: string; name: string; email: string; plan: string; role?: string; mustChangePassword?: boolean; usage: ServerUsage }

export type ServerJob = {
  id: string
  projectId: string | null
  type: string
  status: 'queued' | 'running' | 'done' | 'failed' | 'error'
  stage: string
  progress: number
  error: string | null
}

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
const TOKEN_KEY = 'makerlab-token'

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* storage unavailable */ }
}

export function hasApiToken() {
  return !!getToken()
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json: Record<string, unknown> = {}
  try { json = text ? JSON.parse(text) : {} } catch { json = {} }
  if (!res.ok) throw new ApiError(res.status, String(json.error || 'api_error'), String(json.message || `Request failed (${res.status})`))
  return json as T
}

export async function apiRegister(name: string, email: string, password: string) {
  return request<{ token: string; user: ServerUser }>('POST', '/v1/auth/register', { name, email, password })
}

export async function apiLogin(email: string, password: string) {
  return request<{ token: string; user: ServerUser }>('POST', '/v1/auth/login', { email, password })
}

export async function apiLogout() {
  try { await request('POST', '/v1/auth/logout') } catch { /* session may already be gone */ }
  setToken(null)
}

export async function apiMe() {
  return request<{ user: ServerUser }>('GET', '/v1/me')
}

export async function apiSetPlan(plan: string) {
  return request<{ user: ServerUser }>('POST', '/v1/me/plan', { plan })
}

/** Owner-only: grant any plan to any user (403 for non-admins). */
export async function apiAdminSetPlan(userId: string, plan: string) {
  return request<{ user: ServerUser }>('POST', `/v1/admin/users/${userId}/plan`, { plan })
}

/** Server-metered spend (trend searches, coach credits). 402 when exhausted. */
export async function apiSpendCredits(kind: 'trend' | 'coach' | 'image' | 'website', amount = 1) {
  return request<{ user: ServerUser }>('POST', '/v1/me/spend', { kind, amount })
}

export async function apiCreateProject(type: string, title: string, payload: Record<string, unknown>) {
  return request<{ id: string }>('POST', '/v1/projects', { type, title, payload })
}

export async function apiCreateVideoJob(input: Record<string, unknown>) {
  return request<{ job: ServerJob }>('POST', '/v1/jobs', { type: 'video_render', input })
}

export async function apiCreateProductJob(input: Record<string, unknown>) {
  return request<{ job: ServerJob }>('POST', '/v1/jobs', { type: 'product_export', input })
}

export async function apiGetJob(id: string) {
  return request<{ job: ServerJob }>('GET', `/v1/jobs/${id}`)
}

export type ServerSchedule = {
  id: string
  title: string
  platform: 'youtube' | 'instagram'
  scheduledAt: number
  status: 'scheduled' | 'publishing' | 'published' | 'cancelled' | 'failed'
  payload: Record<string, unknown>
  error: string | null
  createdAt: number
  publishedAt: number | null
}

export async function apiListSchedules() {
  return request<{ schedules: ServerSchedule[] }>('GET', '/v1/autopilot/schedules')
}

export async function apiCreateSchedule(input: { title: string; platform: 'youtube' | 'instagram'; scheduledAt: number; payload?: Record<string, unknown> }) {
  return request<{ schedule: ServerSchedule }>('POST', '/v1/autopilot/schedules', input)
}

export async function apiCancelSchedule(id: string) {
  return request<{ schedule: ServerSchedule }>('POST', `/v1/autopilot/schedules/${id}/cancel`)
}

export async function apiChangePassword(currentPassword: string, newPassword: string) {
  return request<{ user: ServerUser }>('POST', '/v1/me/password', { currentPassword, newPassword })
}

export async function apiForgotPassword(email: string) {
  return request<{ ok: boolean }>('POST', '/v1/auth/forgot', { email })
}

export async function apiResetPassword(email: string, code: string, newPassword: string) {
  return request<{ ok: boolean }>('POST', '/v1/auth/reset', { email, code, newPassword })
}

export type AdminUser = {
  id: string
  name: string
  email: string
  role: string
  plan: string
  mustChangePassword: boolean
  createdAt: number
  usage: ServerUsage
}

export async function apiAdminListUsers() {
  return request<{ users: AdminUser[] }>('GET', '/v1/admin/users')
}

export async function apiAdminSetRole(id: string, role: string) {
  return request<{ user: ServerUser }>('POST', `/v1/admin/users/${id}/role`, { role })
}

export async function apiAdminResetPassword(id: string, newPassword: string) {
  return request<{ ok: boolean }>('POST', `/v1/admin/users/${id}/password`, { newPassword })
}

export async function apiAdminDeleteUser(id: string) {
  return request<{ ok: boolean }>('DELETE', `/v1/admin/users/${id}`)
}

export type TrendResearch = {
  source: string
  topic?: string
  updatedAt: number | null
  stale?: boolean
  points?: { label: string; value: number }[]
  stats?: { videos: number; totalViews: number; avgViews: number; topViews: number; engagement: number }
  videos?: { title: string; channel: string; views: number; likes: number; comments: number; publishedAt: string; url: string }[]
}

export type LiveChannel = { name: string; handle: string; subs: number; views: number; videos: number; publishedAt: string; thumbnail: string }

export type ChannelResearch = { source: string; q?: string; updatedAt: number | null; stale?: boolean; channels?: LiveChannel[] }

export async function apiGetTrendResearch(topic: string) {
  return request<TrendResearch>('GET', `/v1/research/trends?topic=${encodeURIComponent(topic)}`)
}

export async function apiGetChannelResearch(q: string) {
  return request<ChannelResearch>('GET', `/v1/research/channels?q=${encodeURIComponent(q)}`)
}

export async function apiResearchStatus() {
  return request<{ mode: string; hasKey: boolean; entries: { key: string; source: string; updatedAt: number }[] }>('GET', '/v1/admin/research/status')
}

export async function apiRefreshResearch(topic?: string) {
  return request<{ refreshed: number; errors?: string[]; skipped?: string | null; topic?: string }>('POST', '/v1/admin/research/refresh', topic ? { topic } : {})
}

export async function apiHealth() {
  return request<{ ok: boolean }>('GET', '/v1/health')
}
