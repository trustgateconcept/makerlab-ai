import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { HistoryItem, Plan } from './data'
import { seedHistory } from './data'
import { defaultConfig, mergeConfig, parseHex, shade, tint, toHex, type AppConfig, type ToolId, type ToolState } from './config'
import { ApiError, apiLogin, apiLogout, apiMe, apiRegister, apiSetPlan, getToken, hasApiToken, setToken, type ServerUser } from './api'

type User = { name: string; email: string; plan: Plan; mustChangePassword?: boolean }
type Usage = { videosLeft: number; coachCredits: number; images: number; trendSearches: number; websiteBuilds: number; minutes: number; productsLeft: number }
type Toast = { id: number; message: string; kind: 'info' | 'success' | 'warn' }
export type Prefs = { textScale: 'default' | 'large' | 'xlarge'; highContrast: boolean; reduceMotion: boolean; theme: 'light' | 'dark' }

type State = {
  user: User | null
  usage: Usage
  history: HistoryItem[]
  toasts: Toast[]
  prefs: Prefs
  config: AppConfig
  // With a password the API server is authoritative (register-on-first-login
  // for the demo). Without a reachable server, falls back to local demo mode.
  login: (name: string, email: string, password?: string) => Promise<'ok' | 'change-required' | false>
  logout: () => void
  syncMe: () => Promise<boolean>
  upgrade: (plan: Plan) => boolean
  addHistory: (item: Omit<HistoryItem, 'id' | 'createdAt'>) => void
  spend: (key: keyof Usage, amount?: number) => boolean
  grant: (key: keyof Usage, amount: number) => void
  toast: (message: string, kind?: Toast['kind']) => void
  dismiss: (id: number) => void
  setPrefs: (p: Partial<Prefs>) => void
  setBrand: (p: Partial<AppConfig['brand']>) => void
  setLimits: (p: Partial<AppConfig['limits']>) => void
  setPrice: (plan: Plan, p: { monthly?: number; annual?: number }) => void
  setFlag: (id: ToolId, state: ToolState) => void
  setBanner: (p: Partial<AppConfig['banner']>) => void
  resetOwner: () => void
  reset: () => void
}

const defaultPrefs: Prefs = { textScale: 'default', highContrast: false, reduceMotion: false, theme: 'light' }
const KEY = 'makerlab-state-v1'

const Ctx = createContext<State | null>(null)

type Persisted = { user: User | null; usage: Usage; history: HistoryItem[]; prefs?: Prefs; config?: Partial<AppConfig> }

/** A fresh Free account, sized by whatever the owner set in the console. */
function usageFor(limits: AppConfig['limits']): Usage {
  return {
    videosLeft: limits.videos,
    coachCredits: limits.coachCredits,
    images: 0,
    trendSearches: limits.trendSearches,
    websiteBuilds: limits.websiteBuilds,
    minutes: 0,
    productsLeft: limits.products,
  }
}

function load(): Persisted & { config: AppConfig } {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Persisted
      const config = mergeConfig(saved.config)
      // Fill any usage fields older saves don't have yet (e.g. productsLeft).
      return { ...saved, config, usage: { ...usageFor(config.limits), ...saved.usage } }
    }
  } catch {
    /* ignore corrupt state */
  }
  // First visit: signed OUT. Everyone signs up/in with their own identity —
  // no shared demo persona is auto-logged-in (production rule).
  return {
    user: null,
    usage: usageFor(defaultConfig.limits),
    history: [],
    config: defaultConfig,
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const boot = useMemo(() => load(), [])
  const [user, setUser] = useState<User | null>(boot.user)
  const [usage, setUsage] = useState<Usage>(boot.usage)
  const [history, setHistory] = useState<HistoryItem[]>(boot.history)
  const [prefs, setPrefsState] = useState<Prefs>(() => ({
    ...defaultPrefs,
    ...boot.prefs,
    // First run (no saved choice): follow the OS colour scheme.
    theme: boot.prefs?.theme ?? (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  }))
  const [config, setConfig] = useState<AppConfig>(boot.config)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ user, usage, history, prefs, config }))
  }, [user, usage, history, prefs, config])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.contrast = prefs.highContrast ? 'high' : 'normal'
    root.dataset.motion = prefs.reduceMotion ? 'reduced' : 'full'
    root.dataset.scale = prefs.textScale
    root.dataset.theme = prefs.theme
  }, [prefs])

  // Reconcile with the server record on load: plan/balances may have been
  // granted by an admin since this browser last synced. A rejected token
  // (401) signs the browser out instead of showing a stale identity.
  useEffect(() => {
    if (!getToken()) return
    apiMe().then(({ user: su }) => {
      setUser({ name: su.name, email: su.email, plan: (su.plan as Plan) || 'free', mustChangePassword: su.mustChangePassword })
      setUsage(su.usage)
    }).catch(e => {
      if (e instanceof ApiError && e.status === 401) {
        setToken(null)
        setUser(null)
      }
    })
  }, [])

  // Brand colour is a token, so every button, ring and chart follows it.
  // In dark theme the soft fill becomes a deep tint and brand-dark text
  // becomes a light tint, keeping AA contrast on dark surfaces.
  useEffect(() => {
    const root = document.documentElement
    const accent = parseHex(config.brand.accent) ? config.brand.accent : defaultConfig.brand.accent
    root.style.setProperty('--color-brand', accent)
    if (prefs.theme === 'dark') {
      const rgb = parseHex(accent) ?? [109, 74, 245]
      const soft = toHex(rgb.map(c => Math.round(c * 0.32 + 16 * 0.68)) as [number, number, number])
      const softText = toHex(rgb.map(c => Math.round(c * 0.4 + 255 * 0.6)) as [number, number, number])
      root.style.setProperty('--color-brand-dark', softText)
      root.style.setProperty('--color-brand-soft', soft)
    } else {
      root.style.setProperty('--color-brand-dark', shade(accent))
      root.style.setProperty('--color-brand-soft', tint(accent))
    }
    document.title = `${config.brand.name} — ${config.brand.tagline}`
  }, [config.brand.accent, config.brand.name, config.brand.tagline, prefs.theme])

  const toast = useCallback((message: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, message, kind }])
    window.setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200)
  }, [])

  const spend = useCallback((key: keyof Usage, amount = 1) => {
    let ok = true
    setUsage(u => {
      const next = u[key] - amount
      if (next < 0) { ok = false; return u }
      return { ...u, [key]: next }
    })
    if (!ok) toast('You are out of credits for this on your plan.', 'warn')
    return ok
  }, [toast])

  const value = useMemo<State>(() => ({
    user,
    usage,
    history,
    toasts,
    prefs,
    config,
    async login(name, email, password) {
      const em = email.trim()
      if (password && !em) {
        toast('Enter your email to continue.', 'warn')
        return false
      }
      const n = name.trim() || em.split('@')[0] || 'there'
      const applyServer = (su: ServerUser) => {
        setUser({ name: su.name, email: su.email, plan: (su.plan as Plan) || 'free', mustChangePassword: su.mustChangePassword })
        setUsage(su.usage)
        return su
      }
      if (password) {
        try {
          const r = await apiLogin(em, password)
          setToken(r.token)
          const su = applyServer(r.user)
          return su.mustChangePassword ? 'change-required' : 'ok'
        } catch (e) {
          if (e instanceof ApiError && e.status !== 404) {
            // Server answered: unknown account or wrong password. Try
            // registering once (first-run demo), otherwise stay signed out.
            // (404 = static host without an API, e.g. GitHub Pages demo:
            // fall through to local mode below.)
            try {
              const r = await apiRegister(n, em, password)
              setToken(r.token)
              const su = applyServer(r.user)
              return su.mustChangePassword ? 'change-required' : 'ok'
            } catch {
              toast('Could not sign in. Check your password — if this email is registered, the password must match.', 'warn')
              return false
            }
          }
          // Network error: server not running -> local demo mode below.
        }
      }
      const bootstrapPw = password === 'demo1234'
      setUser({ name: n, email: em, plan: 'free', mustChangePassword: bootstrapPw })
      setUsage(usageFor(config.limits))
      return bootstrapPw ? 'change-required' : 'ok'
    },
    logout() {
      void apiLogout()
      setUser(null)
    },
    async syncMe() {
      try {
        const { user: su } = await apiMe()
        setUser({ name: su.name, email: su.email, plan: (su.plan as Plan) || 'free', mustChangePassword: su.mustChangePassword })
        setUsage(su.usage)
        return true
      } catch {
        return false
      }
    },
    upgrade(plan) {
      // Privilege rule: plans are owner-granted only. On the public demo
      // (no server session, non-localhost host) self-upgrade is a no-op;
      // with a server session the API enforces the admin role (403 -> revert
      // to the server record). Localhost dev keeps the instant switch.
      if (!hasApiToken() && !['localhost', '127.0.0.1'].includes(location.hostname)) {
        toast('Plan changes are made by the workspace owner from the admin console.', 'warn')
        return false
      }
      setUser(u => (u ? { ...u, plan } : u))
      if (plan !== 'free') {
        setUsage(u => ({
          ...u,
          videosLeft: Math.max(u.videosLeft, 80),
          coachCredits: Math.max(u.coachCredits, 1000),
          images: Math.max(u.images, 100),
          productsLeft: Math.max(u.productsLeft, 50),
        }))
      }
      void apiSetPlan(plan).then(({ user: su }) => {
        setUser(u => (u ? { ...u, plan: su.plan as Plan, mustChangePassword: su.mustChangePassword } : u))
        setUsage(su.usage)
      }).catch(e => {
        if (e instanceof ApiError && e.status === 403) {
          toast('Only the workspace owner can change plans.', 'warn')
          void apiMe().then(({ user: su }) => {
            setUser({ name: su.name, email: su.email, plan: su.plan as Plan })
            setUsage(su.usage)
          }).catch(() => {})
        }
        // Network/unreachable: local state stands (localhost dev).
      })
      return true
    },
    addHistory(item) {
      setHistory(h => [{ ...item, id: Math.random().toString(36).slice(2, 9), createdAt: Date.now() }, ...h])
    },
    spend,
    grant(key, amount) {
      setUsage(u => ({ ...u, [key]: u[key] + amount }))
    },
    toast,
    dismiss(id) {
      setToasts(t => t.filter(x => x.id !== id))
    },
    setPrefs(p) {
      setPrefsState(prev => ({ ...prev, ...p }))
    },
    setBrand(p) {
      setConfig(c => ({ ...c, brand: { ...c.brand, ...p } }))
    },
    setLimits(p) {
      const limits = { ...config.limits, ...p }
      setConfig(c => ({ ...c, limits: { ...c.limits, ...p } }))
      // Never leave someone holding more than their plan allows.
      setUsage(u => ({
        ...u,
        videosLeft: Math.min(u.videosLeft, limits.videos),
        coachCredits: Math.min(u.coachCredits, limits.coachCredits),
        trendSearches: Math.min(u.trendSearches, limits.trendSearches),
        websiteBuilds: Math.min(u.websiteBuilds, limits.websiteBuilds),
        productsLeft: Math.min(u.productsLeft, limits.products),
      }))
    },
    setPrice(plan, p) {
      setConfig(c => ({ ...c, prices: { ...c.prices, [plan]: { ...c.prices[plan], ...p } } }))
    },
    setFlag(id, state) {
      setConfig(c => ({ ...c, flags: { ...c.flags, [id]: state } }))
    },
    setBanner(p) {
      setConfig(c => ({ ...c, banner: { ...c.banner, ...p } }))
    },
    resetOwner() {
      setConfig(defaultConfig)
      setUsage(u => ({
        ...u,
        videosLeft: Math.min(u.videosLeft, defaultConfig.limits.videos),
        coachCredits: Math.min(u.coachCredits, defaultConfig.limits.coachCredits),
        trendSearches: Math.min(u.trendSearches, defaultConfig.limits.trendSearches),
        websiteBuilds: Math.min(u.websiteBuilds, defaultConfig.limits.websiteBuilds),
        productsLeft: Math.min(u.productsLeft, defaultConfig.limits.products),
      }))
    },
    reset() {
      localStorage.removeItem(KEY)
      setUser({ name: 'Owner', email: 'trustgateconcept@gmail.com', plan: 'free' })
      setUsage(usageFor(config.limits))
      setHistory(seedHistory)
      setPrefsState({ ...defaultPrefs, theme: prefs.theme })
    },
  }), [user, usage, history, toasts, prefs, config, spend, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
