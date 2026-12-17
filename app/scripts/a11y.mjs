/**
 * Legibility gate.
 *
 * Fails the build when a route renders text under 12px, text that misses
 * WCAG AA contrast (4.5:1, or 3:1 for large text), or a control smaller
 * than 24px in either dimension.
 *
 * Usage:
 *   npm run dev                 # in one terminal
 *   npm run check:a11y          # in another
 *
 * Set A11Y_URL to point at preview or staging instead of localhost:5173.
 */
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { chromium } from 'playwright-core'

const require = createRequire(import.meta.url)
const axePath = join(dirname(require.resolve('axe-core/package.json')), 'axe.min.js')

const BASE = (process.env.A11Y_URL || 'http://localhost:5173').replace(/\/$/, '')
const WIDTH = Number(process.env.A11Y_WIDTH || 1366)
const ROUTES = [
  '/dashboard',
  '/video-maker',
  '/image-maker',
  '/product-suite',
  '/product-maker',
  '/website-maker',
  '/faceless-finder',
  '/trend-finder',
  '/store-finder',
  '/product-research',
  '/ad-library',
  '/prompt-maker',
  '/coach',
  '/autopilot',
  '/settings',
  '/history',
  '/pricing',
  '/tutorial',
  '/styleguide',
  '/admin',
]
const MIN_FONT_PX = 12
const MIN_TARGET_PX = 24
const SCALE = process.env.A11Y_SCALE || 'default'
const CONTRAST = process.env.A11Y_CONTRAST === 'high'
const THEME = process.env.A11Y_THEME === 'dark' ? 'dark' : 'light'

const browser = process.env.A11Y_BROWSER === 'chromium'
  ? await chromium.launch({ headless: true })
  : await chromium.launch({ channel: 'msedge', headless: true }).catch(() => chromium.launch({ headless: true }))
const context = await browser.newContext({ viewport: { width: WIDTH, height: 900 }, deviceScaleFactor: 1 })
const page = await context.newPage()

// Start from a clean Free account so gated routes render their real state.
await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
await page.evaluate(({ scale, contrast, theme }) => {
  localStorage.removeItem('makerlab-state-v1')
  if (scale !== 'default' || contrast || theme === 'dark') {
    localStorage.setItem('makerlab-state-v1', JSON.stringify({
      user: { name: 'Victor', email: 'victor@example.com', plan: 'free' },
      usage: { videosLeft: 12, coachCredits: 40, images: 0, trendSearches: 20, websiteBuilds: 6, minutes: 0, productsLeft: 0 },
      history: [],
      prefs: { textScale: scale, highContrast: contrast, reduceMotion: false, theme },
    }))
  }
}, { scale: SCALE, contrast: CONTRAST, theme: THEME })

const fontCheck = `(() => {
  const out = []
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg')) continue
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    const size = parseFloat(cs.fontSize)
    if (size < ${MIN_FONT_PX}) {
      out.push({ sample: (el.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 48), size, tag: el.tagName.toLowerCase() })
    }
  }
  return out
})()`

const placeholderCheck = `(() => {
  const out = []
  const parse = c => { const m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] } }
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
  const bgOf = el => { let n = el; while (n && n !== document.documentElement) { const bg = parse(getComputedStyle(n).backgroundColor); if (bg && bg.a > 0.5) return bg; n = n.parentElement } return { r: 255, g: 255, b: 255, a: 1 } }
  for (const el of document.querySelectorAll('input, textarea')) {
    if (!el.placeholder) continue
    const cs = getComputedStyle(el, '::placeholder')
    const fg = parse(cs.color)
    if (!fg) continue
    const r = ratio(fg, bgOf(el))
    if (r < 4.5) out.push({ sample: el.placeholder.slice(0, 48), ratio: +r.toFixed(2) })
  }
  return out
})()`

const results = []
let failed = false

for (const route of ROUTES) {
  let smallText = []
  let badPlaceholders = []
  let axe = []
  let overflow = 0

  // Dev-server HMR can reload the page mid-measurement; retry once.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(350)
      // Make sure the seeded theme was actually applied before measuring
      // (guards against HMR/CSS transient measuring the wrong theme).
      await page.waitForFunction(t => document.documentElement.dataset.theme === t, THEME, { timeout: 4000 }).catch(() => {})
      await page.waitForTimeout(150)
      await page.addScriptTag({ path: axePath })
      axe = await page.evaluate(async () => {
        const res = await window.axe.run(document, {
          runOnly: { type: 'rule', values: ['color-contrast', 'target-size'] },
          resultTypes: ['violations'],
        })
        return res.violations.map(v => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.slice(0, 6).map(n => ({ target: n.target.join(' '), summary: (n.failureSummary || '').split('\n').slice(1, 2).join(' ') })),
          count: v.nodes.length,
        }))
      })
      smallText = await page.evaluate(fontCheck)
      badPlaceholders = await page.evaluate(placeholderCheck)
      overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
      break
    } catch (err) {
      if (attempt === 1) throw err
      await page.waitForTimeout(600)
    }
  }

  const contrastNodes = axe.find(v => v.id === 'color-contrast')?.count ?? 0
  const targetNodes = axe.find(v => v.id === 'target-size')?.count ?? 0
  const row = {
    route,
    smallText: smallText.length,
    contrast: contrastNodes,
    smallTargets: targetNodes,
    placeholder: badPlaceholders.length,
    overflow,
    samples: {
      smallText: smallText.slice(0, 4),
      contrast: axe.find(v => v.id === 'color-contrast')?.nodes.slice(0, 3) ?? [],
      targets: axe.find(v => v.id === 'target-size')?.nodes.slice(0, 3) ?? [],
      placeholder: badPlaceholders.slice(0, 3),
    },
  }
  results.push(row)
  if (row.smallText || row.contrast || row.smallTargets || row.placeholder || row.overflow > 1) failed = true
}

await browser.close()

const pad = (v, n) => String(v).padEnd(n)
console.log(`\nLegibility gate — ${BASE} at ${WIDTH}px · ${THEME} · text ${SCALE}${CONTRAST ? ' · high contrast' : ''} · floor ${MIN_FONT_PX}px / target ${MIN_TARGET_PX}px`)
console.log(pad('route', 22) + pad('<12px', 8) + pad('contrast', 10) + pad('targets', 9) + pad('placeholder', 13) + 'overflow')
for (const r of results) {
  console.log(pad(r.route, 22) + pad(r.smallText, 8) + pad(r.contrast, 10) + pad(r.smallTargets, 9) + pad(r.placeholder, 13) + r.overflow)
}

if (failed) {
  console.log('\nDetails')
  for (const r of results) {
    const any = r.smallText || r.contrast || r.smallTargets || r.placeholder || r.overflow > 1
    if (!any) continue
    console.log(`\n${r.route}`)
    if (r.smallText) console.log('  small text:', JSON.stringify(r.samples.smallText))
    if (r.contrast) console.log('  contrast:', JSON.stringify(r.samples.contrast))
    if (r.smallTargets) console.log('  targets:', JSON.stringify(r.samples.targets))
    if (r.placeholder) console.log('  placeholder:', JSON.stringify(r.samples.placeholder))
    if (r.overflow > 1) console.log('  horizontal overflow:', r.overflow + 'px')
  }
  console.log(`\nFAIL: ${results.filter(r => r.smallText || r.contrast || r.smallTargets || r.placeholder || r.overflow > 1).length}/${results.length} routes have legibility issues.`)
  process.exit(1)
}

console.log(`\nPASS: all ${results.length} routes meet the 12px floor, AA contrast, 24px targets and have no horizontal overflow.`)
