import type { Plan } from './data'

/**
 * Owner-controlled configuration.
 *
 * Everything in here is meant to be changed from the owner console (/admin)
 * without a rebuild. It is persisted with the rest of the demo state, so a
 * reload — or a different person on the same browser — sees the same settings.
 */

export type ToolId =
  | '/video-maker'
  | '/image-maker'
  | '/product-suite'
  | '/prompt-maker'
  | '/faceless-finder'
  | '/trend-finder'
  | '/store-finder'
  | '/product-research'
  | '/ad-library'
  | '/coach'
  | '/autopilot'

export type ToolState = 'live' | 'preview' | 'off'

export type Tone = 'info' | 'success' | 'warn'

export type AppConfig = {
  brand: {
    name: string
    tagline: string
    supportEmail: string
    accent: string
  }
  /** What a new Free account starts with. Also used as the display ceiling. */
  limits: {
    videos: number
    coachCredits: number
    trendSearches: number
    websiteBuilds: number
    /** Free-plan product exports. 0 = paywall at export (Pro grants 25). */
    products: number
  }
  /** Server-side source of truth in production. Editable here for the demo. */
  prices: Record<Plan, { monthly: number; annual: number }>
  flags: Record<ToolId, ToolState>
  banner: {
    enabled: boolean
    message: string
    tone: Tone
  }
}

export const toolNames: Record<ToolId, string> = {
  '/video-maker': 'Video Maker',
  '/image-maker': 'Image Maker',
  '/product-suite': 'Digital Product Suite',
  '/prompt-maker': 'Prompt Maker',
  '/faceless-finder': 'Faceless Finder',
  '/trend-finder': 'Trend Finder',
  '/store-finder': 'Store Finder',
  '/product-research': 'Product Research',
  '/ad-library': 'Ad Library',
  '/coach': 'AI Coach',
  '/autopilot': 'Autopilot',
}

export const defaultConfig: AppConfig = {
  brand: {
    name: 'NichePilot Lab',
    tagline: 'The AI Business Creation Engine',
    supportEmail: 'support@nichepilotlab.com',
    accent: '#6d4af5',
  },
  limits: { videos: 12, coachCredits: 40, trendSearches: 20, websiteBuilds: 6, products: 0 },
  prices: {
    free: { monthly: 0, annual: 0 },
    pro: { monthly: 44, annual: 249 },
    premium: { monthly: 79, annual: 479 },
    ultimate: { monthly: 149, annual: 899 },
  },
  flags: {
    '/video-maker': 'live',
    '/image-maker': 'live',
    '/product-suite': 'live',
    '/prompt-maker': 'live',
    '/faceless-finder': 'live',
    '/trend-finder': 'live',
    '/store-finder': 'live',
    '/product-research': 'live',
    '/ad-library': 'preview',
    '/coach': 'live',
    '/autopilot': 'live',
  },
  banner: { enabled: false, message: 'New: monthly plans now include the full product suite.', tone: 'info' },
}

/** Fills in anything a saved state from an older version is missing. */
export function mergeConfig(saved?: Partial<AppConfig> | null): AppConfig {
  const c = saved ?? {}
  const brand = { ...defaultConfig.brand, ...c.brand }
  // Brand migration: saves carrying the MakerLab AI identity (old name or
  // old taglines) pick up the current NichePilot Lab brand.
  if (c.brand?.name === 'MakerLab AI' || c.brand?.tagline === 'Create · Research · Automate' || c.brand?.tagline === 'Research · Create · Run on Autopilot') {
    brand.name = defaultConfig.brand.name
    brand.tagline = defaultConfig.brand.tagline
    if (c.brand?.supportEmail === 'support@makerlab.ai') brand.supportEmail = defaultConfig.brand.supportEmail
  }
  return {
    brand,
    limits: { ...defaultConfig.limits, ...c.limits },
    prices: {
      free: { ...defaultConfig.prices.free, ...c.prices?.free },
      pro: { ...defaultConfig.prices.pro, ...c.prices?.pro },
      premium: { ...defaultConfig.prices.premium, ...c.prices?.premium },
      ultimate: { ...defaultConfig.prices.ultimate, ...c.prices?.ultimate },
    },
    flags: { ...defaultConfig.flags, ...c.flags },
    banner: { ...defaultConfig.banner, ...c.banner },
  }
}

const clampChannel = (n: number) => Math.max(0, Math.min(255, Math.round(n)))

export function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const v = parseInt(m[1], 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

export function toHex([r, g, b]: [number, number, number]) {
  return '#' + [r, g, b].map(n => clampChannel(n).toString(16).padStart(2, '0')).join('')
}

/** Darkens toward black. Used for the hover state of the primary colour. */
export function shade(hex: string, amount = 0.18) {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  return toHex(rgb.map(n => n * (1 - amount)) as [number, number, number])
}

/** Mixes toward white. Used for tinted surfaces such as `bg-brand-soft`. */
export function tint(hex: string, amount = 0.9) {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  return toHex(rgb.map(n => n + (255 - n) * amount) as [number, number, number])
}

/** Relative luminance, for the live contrast read-out in the console. */
export function luminance(hex: string) {
  const rgb = parseHex(hex)
  if (!rgb) return 0
  const [r, g, b] = rgb.map(v => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  const l1 = luminance(a)
  const l2 = luminance(b)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

/** Flag lookup that tolerates any pathname. */
export function flagOf(flags: Record<ToolId, ToolState>, path: string): ToolState | undefined {
  return flags[path as ToolId]
}

export const accentPresets = ['#6d4af5', '#0f766e', '#b45309', '#be123c', '#1d4ed8', '#4d7c0f']
