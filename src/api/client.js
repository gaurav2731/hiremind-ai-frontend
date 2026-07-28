import axios from 'axios'

// ─── API Base URL ───────────────────────────────────────────────────────
//
// In development, Vite proxies /api → localhost:8000 (see vite.config.js).
// In production (separate frontend/backend deploys on Vercel), you MUST set
// VITE_API_URL in the frontend Vercel project to the backend's deployed URL
//   e.g.  https://hiremind-ai-backend.vercel.app
// If unset, falls back to '/api' (same-origin — fine only for monolith deploys).
//
const baseURL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/+$/, '') + '/api'
  : '/api'

export const apiClient = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

// ─── Auth request interceptor ───────────────────────────────────────────
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── IsRateLimit helper (exported for testing) ─────────────────────────
export const isRateLimit = (str) =>
  /rate\s*limit|429|free-models-per-day|daily.*quota/i.test(str ?? '')

// ─── Friendly rate-limit message ────────────────────────────────────────
export const RATE_LIMIT_MESSAGE =
  '🚦 Daily API rate limit reached. Your free requests have run out for today.\n\n' +
  '💡 **Next steps:**\n' +
  '1. Add billing credits at platform.openai.com/settings/organization/billing\n' +
  '2. Or wait until the rate limit resets (typically 24h)\n' +
  '3. Or switch to a different API provider (set LLM_BASE_URL in .env)'

// ─── Response error handler (exported for testing) ──────────────────────
// Processes API errors before they reach component catch blocks.
export function handleResponseError(error) {
  const status = error.response?.status
  const detail = error.response?.data?.detail

  // ── 401 — Token expired/invalid ────────────────────────────────────
  if (status === 401) {
    localStorage.removeItem('access_token')
    localStorage.removeItem('hiremind_user')
    if (!window.location.pathname.startsWith('/auth')) {
      window.location.href = '/auth'
    }
  }

  // ── 429 — Rate limit exceeded (if backend properly propagates it) ──
  if (status === 429) {
    error.response.data.detail = RATE_LIMIT_MESSAGE
    return Promise.reject(error)
  }

  // ── 500 — Check for rate-limit wrapped inside, or strip JSON blobs ─
  if (status === 500 && detail && typeof detail === 'string') {
    if (isRateLimit(detail)) {
      // The backend caught an OpenAI 429 and re-wrapped it as a 500.
      error.response.data.detail = RATE_LIMIT_MESSAGE
    } else {
      // Generic 500 — strip any inline JSON blobs that leak internal
      // implementation details and are useless to the user.
      const cleaned = detail
        .replace(/\{.*\}/gs, '')
        .trim()
        .replace(/Error code: \d+\s*-\s*/, '')
        .replace(/:\s*$/, '')
      if (cleaned && cleaned.length < detail.length) {
        error.response.data.detail = cleaned
      }
    }
  }

  return Promise.reject(error)
}

// ─── Register interceptor ───────────────────────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  handleResponseError
)
