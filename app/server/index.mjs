// MakerLab Phase-1 API server — zero dependencies (Node >= 22 built-ins only).
//
// Run:  npm run server          (http://localhost:8787)
// Env:  PORT (8787) · HOST (127.0.0.1) · MAKERLAB_DB · SEED_DEMO=0 · JOB_TICK_MS (700)
//
// What is real here: accounts (scrypt-hashed passwords), bearer sessions,
// projects, background-attempted jobs with stage progression, and an
// append-only credit ledger. Balances are enforced server-side; the SPA's
// localStorage state is only a cache/fallback when this server is not running.
// What is still mocked: generation/renderer stages are simulated ticks —
// the queue, metering and failure-refund path are the real parts a future
// worker (ffmpeg/TTS/LLM adapters, Postgres, Redis) plugs into.

import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { scryptSync, randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { dirname, join, normalize, resolve, extname } from 'node:path'
import { createResearchService } from './research.mjs'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '127.0.0.1'
const DB_PATH = process.env.MAKERLAB_DB || join(here, 'data', 'makerlab.db')
const JOB_TICK_MS = Number(process.env.JOB_TICK_MS || 700)
const PLANS = ['free', 'pro', 'premium', 'ultimate']

mkdirSync(dirname(DB_PATH), { recursive: true })
const db = new DatabaseSync(DB_PATH)
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  videos_left INTEGER NOT NULL DEFAULT 0,
  coach_credits INTEGER NOT NULL DEFAULT 0,
  images_left INTEGER NOT NULL DEFAULT 0,
  trend_searches_left INTEGER NOT NULL DEFAULT 0,
  website_builds_left INTEGER NOT NULL DEFAULT 0,
  minutes_used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  payload TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id TEXT,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  stage TEXT NOT NULL DEFAULT 'scripting',
  progress INTEGER NOT NULL DEFAULT 0,
  input TEXT,
  error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE TABLE IF NOT EXISTS credit_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref_type TEXT,
  ref_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  action TEXT NOT NULL,
  meta TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'youtube',
  scheduled_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  payload TEXT,
  error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  published_at INTEGER
);
CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS research_cache (
  key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  source TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_ledger_user ON credit_ledger(user_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id, created_at DESC);
`)

const now = () => Date.now()
const sha = s => createHash('sha256').update(s).digest('hex')

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString('hex')
}

function audit(userId, action, meta = {}) {
  db.prepare('INSERT INTO audit_log (user_id, action, meta, created_at) VALUES (?, ?, ?, ?)')
    .run(userId, action, JSON.stringify(meta), now())
}

// Balance columns are the fast path; the ledger is the proof. Every change
// goes through adjust() inside one transaction so both always agree.
const BALANCE_COLUMN = {
  video: 'videos_left', coach: 'coach_credits', image: 'images_left',
  trend: 'trend_searches_left', website: 'website_builds_left', product: 'products_left',
}

// Migration for databases created before product exports (Hero 3).
if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'products_left')) {
  db.exec('ALTER TABLE users ADD COLUMN products_left INTEGER NOT NULL DEFAULT 0')
}

function adjust(userId, kind, delta, reason, refType = null, refId = null) {
  const col = BALANCE_COLUMN[kind]
  const user = db.prepare(`SELECT ${col} AS bal FROM users WHERE id = ?`).get(userId)
  if (!user) throw new Error('user not found')
  const after = user.bal + delta
  db.prepare(`UPDATE users SET ${col} = ? WHERE id = ?`).run(after, userId)
  db.prepare('INSERT INTO credit_ledger (user_id, kind, delta, balance_after, reason, ref_type, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(userId, kind, delta, after, reason, refType, refId, now())
  return after
}

function grantFreePlan(userId) {
  adjust(userId, 'video', 12, 'free_plan_grant')
  adjust(userId, 'coach', 40, 'free_plan_grant')
  adjust(userId, 'trend', 20, 'free_plan_grant')
  adjust(userId, 'website', 6, 'free_plan_grant')
}

// Migration: owner role (plan privilege is admin-granted only, never self-service).
if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'role')) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
}
// The seeded demo account is the workspace owner.
db.exec("UPDATE users SET role='admin' WHERE email='trustgateconcept@gmail.com'")

// Forced-change flag: 1 while an account still uses the seeded default password.
if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'password_is_default')) {
  db.exec('ALTER TABLE users ADD COLUMN password_is_default INTEGER NOT NULL DEFAULT 0')
}

function createUser(name, email, password, role = 'user', isDefaultPassword = false) {
  const id = randomUUID()
  const salt = randomBytes(16).toString('hex')
  db.prepare('INSERT INTO users (id, name, email, password_hash, salt, plan, role, password_is_default, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, name, email, hashPassword(password, salt), salt, 'free', role, isDefaultPassword ? 1 : 0, now())
  grantFreePlan(id)
  audit(id, 'user.registered', { email, plan: 'free' })
  return id
}

function publicUser(u) {
  return {
    id: u.id, name: u.name, email: u.email, plan: u.plan, role: u.role ?? 'user',
    mustChangePassword: u.password_is_default === 1,
    usage: {
      videosLeft: u.videos_left, coachCredits: u.coach_credits, images: u.images_left,
      trendSearches: u.trend_searches_left, websiteBuilds: u.website_builds_left, minutes: u.minutes_used,
      productsLeft: u.products_left ?? 0,
    },
  }
}

/** Applies a plan + paid floors in one transaction. Actor is audited. */
function applyPlan(userId, plan, actorId, action) {
  return withTransaction(() => {
    db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(plan, userId)
    if (plan !== 'free') {
      const grants = { video: 80, coach: 1000, image: 100, product: 50 }
      for (const [kind, floor] of Object.entries(grants)) {
        const col = BALANCE_COLUMN[kind]
        const cur = db.prepare(`SELECT ${col} bal FROM users WHERE id = ?`).get(userId).bal
        if (cur < floor) adjust(userId, kind, floor - cur, 'plan_upgrade_grant', 'plan', plan)
      }
    }
    audit(actorId, action, { plan, userId })
    return db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
  })
}

function issueSession(userId) {
  const token = randomBytes(32).toString('hex')
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(sha(token), userId, now(), now() + 30 * 24 * 3600 * 1000)
  return token
}

function userByToken(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token) return null
  const s = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(sha(token))
  if (!s || s.expires_at < now()) return null
  return db.prepare('SELECT * FROM users WHERE id = ?').get(s.user_id) || null
}

function withTransaction(fn) {
  db.exec('BEGIN')
  try { const r = fn(); db.exec('COMMIT'); return r }
  catch (e) { db.exec('ROLLBACK'); throw e }
}

// Seeded owner account (disable with SEED_DEMO=0). Email/name/password are
// env-driven: SEED_OWNER_EMAIL (default the owner's Gmail), SEED_OWNER_NAME,
// SEED_PASSWORD. Local dev defaults: trustgateconcept@gmail.com + demo1234.
// Deployed instances MUST set SEED_PASSWORD to a strong secret.
const SEED_OWNER_EMAIL = process.env.SEED_OWNER_EMAIL || 'trustgateconcept@gmail.com'
if (process.env.SEED_DEMO !== '0' && !db.prepare('SELECT id FROM users WHERE email = ?').get(SEED_OWNER_EMAIL)) {
  const seedPassword = process.env.SEED_PASSWORD || 'demo1234'
  const id = createUser(process.env.SEED_OWNER_NAME || 'Owner', SEED_OWNER_EMAIL, seedPassword, 'admin', !process.env.SEED_PASSWORD)
  console.log(`[seed] owner account ${SEED_OWNER_EMAIL} created (${id})${process.env.SEED_PASSWORD ? '' : ' password: demo1234'}`)
}

// ---- job worker: advances queued jobs one stage per tick ------------------
const STAGES = ['scripting', 'voicing', 'imaging', 'assembling', 'encoding']
const PRODUCT_STAGES = ['outlining', 'writing', 'formatting', 'packaging']
const CHARGE_KIND = { video_render: 'video', product_export: 'product' }
const JOB_STAGES = { video_render: STAGES, product_export: PRODUCT_STAGES }

function tickJobs() {
  const jobs = db.prepare("SELECT * FROM jobs WHERE status IN ('queued','running') ORDER BY created_at ASC LIMIT 5").all()
  for (const job of jobs) {
    const input = safeJson(job.input, {})
    const stages = JOB_STAGES[job.type] || STAGES
    const idx = stages.indexOf(job.stage)
    const failKey = typeof input.topic === 'string' ? input.topic : (typeof input.title === 'string' ? input.title : '')
    const failing = failKey.includes('__FAIL__')

    if (failing && job.stage === stages[stages.length - 1]) {
      withTransaction(() => {
        db.prepare("UPDATE jobs SET status='failed', stage='failed', error=?, updated_at=?, completed_at=? WHERE id=?")
          .run('Simulated render failure (input contained __FAIL__)', now(), now(), job.id)
        adjust(job.user_id, CHARGE_KIND[job.type] || 'video', 1, 'job_refund', 'job', job.id)
        audit(job.user_id, 'job.failed', { jobId: job.id, refunded: 1 })
      })
      continue
    }

    if (idx >= stages.length - 1) {
      withTransaction(() => {
        db.prepare("UPDATE jobs SET status='done', stage='done', progress=100, updated_at=?, completed_at=? WHERE id=?")
          .run(now(), now(), job.id)
        audit(job.user_id, 'job.done', { jobId: job.id })
      })
    } else {
      const stage = stages[idx + 1]
      db.prepare("UPDATE jobs SET status='running', stage=?, progress=?, updated_at=? WHERE id=?")
        .run(stage, Math.round(((idx + 2) / (stages.length + 1)) * 100), now(), job.id)
    }
  }
}
setInterval(tickJobs, JOB_TICK_MS)

// ---- autopilot publisher: due schedules go publishing -> published ---------
// Simulated publish step (real YouTube/Instagram API lands here later); the
// queue, entitlement and lifecycle around it are the real Phase-1 mechanism.
function tickAutopilot() {
  const nowMs = now()
  const due = db.prepare("SELECT id, user_id FROM schedules WHERE status='scheduled' AND scheduled_at<=?").all(nowMs)
  for (const s of due) {
    db.prepare("UPDATE schedules SET status='publishing', updated_at=? WHERE id=?").run(nowMs, s.id)
    audit(s.user_id, 'autopilot.publishing', { scheduleId: s.id })
  }
  const ready = db.prepare("SELECT id, user_id FROM schedules WHERE status='publishing' AND updated_at<=?").all(nowMs - 1400)
  for (const s of ready) {
    withTransaction(() => {
      db.prepare("UPDATE schedules SET status='published', published_at=?, updated_at=? WHERE id=?").run(nowMs, nowMs, s.id)
      audit(s.user_id, 'autopilot.published', { scheduleId: s.id })
    })
  }
}
setInterval(tickAutopilot, JOB_TICK_MS)

// ---- research data service (P1): live YouTube cache, sample fallback -------
const RESEARCH_TOPICS = (process.env.RESEARCH_TOPICS || 'chatgpt,ai tools,gut health,finance,sleep,history,productivity,faceless youtube').split(',').map(s => s.trim()).filter(Boolean)
const research = createResearchService({
  db,
  apiKey: process.env.YOUTUBE_API_KEY || '',
  baseUrl: process.env.YOUTUBE_API_BASE || undefined,
  ttlMs: Number(process.env.RESEARCH_TTL_MS || 6 * 3600 * 1000),
})
if (process.env.YOUTUBE_API_KEY) {
  setTimeout(() => {
    research.refreshAll(RESEARCH_TOPICS)
      .then(r => console.log('[research] boot refresh', JSON.stringify(r)))
      .catch(e => console.error('[research] boot refresh failed', e.message))
  }, 3000)
}

// ---- http plumbing ---------------------------------------------------------
function safeJson(text, fallback) {
  try { return text ? JSON.parse(text) : fallback } catch { return fallback }
}

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'",
}

function send(res, status, body) {
  const payload = body === undefined ? '' : JSON.stringify(body)
  res.writeHead(status, { ...SECURITY_HEADERS, 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(payload) })
  res.end(payload)
}

function cors(req, res) {
  const origin = req.headers.origin || ''
  const allowed = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ? origin : '*'
  res.setHeader('access-control-allow-origin', allowed)
  res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS')
  res.setHeader('access-control-allow-headers', 'content-type, authorization')
  res.setHeader('vary', 'Origin')
}

// Per-IP fixed-window limiter for the auth surface (in-memory Phase-1;
// move to Redis with the job queue later). True when over the limit.
const rateBuckets = new Map()
function rateLimited(req, group, limit) {
  const fwd = (req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  const ip = fwd || req.socket?.remoteAddress || 'unknown'
  const key = `${group}:${ip}`
  const nowMs = Date.now()
  const bucket = rateBuckets.get(key)
  if (!bucket || nowMs - bucket.start >= 60000) {
    rateBuckets.set(key, { start: nowMs, count: 1 })
    return false
  }
  bucket.count += 1
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) if (nowMs - v.start >= 60000) rateBuckets.delete(k)
  }
  return bucket.count > limit
}
const rateLimitedBody = { error: 'rate_limited', message: 'Too many attempts — wait a minute and try again.' }

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', c => {
      size += c.length
      if (size > 1_000_000) { reject(Object.assign(new Error('body too large'), { status: 413 })); req.destroy() }
      chunks.push(c)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch { reject(Object.assign(new Error('invalid JSON'), { status: 400 })) }
    })
    req.on('error', reject)
  })
}

function jobView(j) {
  return {
    id: j.id, projectId: j.project_id, type: j.type, status: j.status, stage: j.stage,
    progress: j.progress, input: safeJson(j.input, {}), error: j.error,
    createdAt: j.created_at, updatedAt: j.updated_at, completedAt: j.completed_at,
  }
}

// ---- built SPA (production): serve ../dist same-origin with the API -------
const DIST_DIR = resolve(here, '..', 'dist')
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon',
  '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp',
}

function tryServeStatic(res, path) {
  if (!existsSync(DIST_DIR)) return false
  let decoded = path
  try { decoded = decodeURIComponent(path) } catch { decoded = path }
  const rel = normalize(decoded).replace(/^(\.\.[/\\])+/, '')
  const file = resolve(DIST_DIR, '.' + (rel.startsWith('/') || rel.startsWith('\\') ? rel : '/' + rel))
  if (!file.startsWith(DIST_DIR)) return false
  let target = file
  if (!existsSync(target) || !statSync(target).isFile()) {
    if (extname(decoded)) return false // missing asset -> 404 JSON below
    target = join(DIST_DIR, 'index.html') // SPA fallback for client routes
    if (!existsSync(target)) return false
  }
  const body = readFileSync(target)
  const ext = extname(target).toLowerCase()
  const cache = target.includes(`${join('assets')}`) && ext !== '.html'
    ? 'public, max-age=31536000, immutable'
    : 'no-cache'
  res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': MIME[ext] || 'application/octet-stream', 'content-length': body.length, 'cache-control': cache })
  res.end(body)
  return true
}

function scheduleView(s) {
  return {
    id: s.id, title: s.title, platform: s.platform, scheduledAt: s.scheduled_at,
    status: s.status, payload: safeJson(s.payload, {}), error: s.error,
    createdAt: s.created_at, updatedAt: s.updated_at, publishedAt: s.published_at,
  }
}

const server = createServer(async (req, res) => {
  cors(req, res)
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end() }
  const url = new URL(req.url, 'http://localhost')
  const path = url.pathname.replace(/\/$/, '') || '/'

  try {
    if (req.method === 'GET' && (path === '/health' || path === '/v1/health')) {
      const counts = db.prepare("SELECT status, COUNT(*) c FROM jobs GROUP BY status").all()
      return send(res, 200, { ok: true, service: 'makerlab-api', db: 'sqlite', jobs: Object.fromEntries(counts.map(c => [c.status, c.c])) })
    }

    // Built SPA (production single-origin): non-API GETs serve dist/ + fallback.
    if (req.method === 'GET' && !path.startsWith('/v1') && tryServeStatic(res, path)) return

    const body = req.method === 'POST' ? await readBody(req) : {}

    // -- auth ---------------------------------------------------------------
    if (req.method === 'POST' && path === '/v1/auth/register') {
      if (rateLimited(req, 'register', 10)) return send(res, 429, rateLimitedBody)
      const name = String(body.name || '').trim()
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 422, { error: 'invalid_input', message: 'Name and a valid email are required.' })
      if (password.length < 8) return send(res, 422, { error: 'weak_password', message: 'Password must be at least 8 characters.' })
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return send(res, 409, { error: 'email_taken', message: 'An account with this email already exists.' })
      const token = withTransaction(() => { const id = createUser(name, email, password); return issueSession(id) })
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
      return send(res, 201, { token, user: publicUser(user) })
    }

    if (req.method === 'POST' && path === '/v1/auth/login') {
      if (rateLimited(req, 'login', 10)) return send(res, 429, rateLimitedBody)
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
      const ok = user && timingSafeEqual(Buffer.from(hashPassword(password, user.salt)), Buffer.from(user.password_hash))
      if (!ok) {
        audit(user?.id || null, 'auth.login_failed', { email })
        return send(res, 401, { error: 'invalid_credentials', message: 'Email or password is incorrect.' })
      }
      const token = issueSession(user.id)
      audit(user.id, 'auth.login', {})
      return send(res, 200, { token, user: publicUser(user) })
    }

    // Email-code password reset (ERP-style). Always responds 200 generically
    // (no account enumeration). Delivery: Resend when RESEND_API_KEY is set
    // (from RESET_FROM_EMAIL or noreply@nichepilotlab.com); otherwise the code
    // is logged server-side for local dev only.
    if (req.method === 'POST' && path === '/v1/auth/forgot') {
      if (rateLimited(req, 'forgot', 5)) return send(res, 429, rateLimitedBody)
      const email = String(body.email || '').trim().toLowerCase()
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
      if (user) {
        const code = String(Math.floor(100000 + Math.random() * 900000))
        db.prepare('INSERT INTO password_resets (id, user_id, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(randomUUID(), user.id, sha(`${user.id}:${code}`), now() + 15 * 60 * 1000, now())
        audit(user.id, 'password.reset_requested', {})
        if (process.env.RESEND_API_KEY) {
          try {
            const resp = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.RESEND_API_KEY}` },
              body: JSON.stringify({
                from: process.env.RESET_FROM_EMAIL || 'NichePilot Lab <noreply@nichepilotlab.com>',
                to: [email],
                subject: 'Your NichePilot Lab password reset code',
                text: `Your password reset code is ${code}. It expires in 15 minutes. If you did not request this, ignore this email.`,
              }),
            })
            if (!resp.ok) console.error('[auth] reset email failed', resp.status, (await resp.text()).slice(0, 300))
            else console.log('[auth] reset email queued to', email)
          } catch (e) { console.error('[auth] reset email failed', e) }
        } else {
          console.log(`[auth] password reset code for ${email}: ${code}`)
        }
      }
      return send(res, 200, { ok: true })
    }

    if (req.method === 'POST' && path === '/v1/auth/reset') {
      if (rateLimited(req, 'reset', 10)) return send(res, 429, rateLimitedBody)
      const email = String(body.email || '').trim().toLowerCase()
      const code = String(body.code || '').trim()
      const next = String(body.newPassword || '')
      if (next.length < 8) return send(res, 422, { error: 'weak_password', message: 'New password must be at least 8 characters.' })
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
      const invalid = () => send(res, 400, { error: 'invalid_code', message: 'That code is invalid or expired. Request a new one.' })
      if (!user || !code) return invalid()
      const row = db.prepare('SELECT * FROM password_resets WHERE user_id = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1').get(user.id)
      if (!row || row.expires_at < now()) return invalid()
      const expected = Buffer.from(row.code_hash)
      const given = Buffer.from(sha(`${user.id}:${code}`))
      if (expected.length !== given.length || !timingSafeEqual(expected, given)) return invalid()
      const salt = randomBytes(16).toString('hex')
      withTransaction(() => {
        db.prepare('UPDATE users SET password_hash = ?, salt = ?, password_is_default = 0 WHERE id = ?').run(hashPassword(next, salt), salt, user.id)
        db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(now(), row.id)
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id)
        audit(user.id, 'password.reset', {})
      })
      return send(res, 200, { ok: true })
    }

    if (req.method === 'POST' && path === '/v1/auth/logout') {
      const header = req.headers.authorization || ''
      if (header.startsWith('Bearer ')) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(header.slice(7).trim()))
      return send(res, 204)
    }

    // -- everything below needs a session ------------------------------------
    const me = userByToken(req)
    if (!me) return send(res, 401, { error: 'unauthorized', message: 'Sign in required.' })

    if (req.method === 'GET' && path === '/v1/me') return send(res, 200, { user: publicUser(me) })

    if (req.method === 'GET' && path === '/v1/me/usage') {
      const ledger = db.prepare('SELECT kind, delta, balance_after, reason, ref_type, ref_id, created_at FROM credit_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 50').all(me.id)
      return send(res, 200, { user: publicUser(me), ledger })
    }

    // Plan changes are owner-granted ONLY (never self-service). Admins may
    // switch their own plan here; granting anyone else uses the admin route
    // below. Production billing will replace both with Stripe webhooks.
    if (req.method === 'POST' && path === '/v1/me/plan') {
      if (me.role !== 'admin') return send(res, 403, { error: 'admin_required', message: 'Only the workspace owner can change plans.' })
      const plan = String(body.plan || '')
      if (!PLANS.includes(plan)) return send(res, 422, { error: 'invalid_plan' })
      return send(res, 200, { user: publicUser(applyPlan(me.id, plan, me.id, 'plan.changed')) })
    }

    if (req.method === 'POST' && path.startsWith('/v1/admin/users/') && path.endsWith('/plan')) {
      if (me.role !== 'admin') return send(res, 403, { error: 'admin_required', message: 'Only the workspace owner can change plans.' })
      const plan = String(body.plan || '')
      if (!PLANS.includes(plan)) return send(res, 422, { error: 'invalid_plan' })
      const targetId = path.split('/')[4]
      const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId)
      if (!target) return send(res, 404, { error: 'not_found', message: 'User not found.' })
      return send(res, 200, { user: publicUser(applyPlan(targetId, plan, me.id, 'admin.plan_granted')) })
    }

    // Server-metered spend for research/coach actions. Trend searches are
    // free-plan metered only (paid plans show "Unlimited" research in the UI);
    // coach credits are metered on every plan. Charge + ledger are atomic.
    if (req.method === 'POST' && path === '/v1/me/spend') {
      const kind = String(body.kind || '')
      const amount = Number(body.amount ?? 1)
      if (!BALANCE_COLUMN[kind] || !Number.isInteger(amount) || amount < 1 || amount > 100) {
        return send(res, 422, { error: 'invalid_spend', message: 'kind must be trend/coach/image/website and amount 1-100.' })
      }
      if (kind === 'trend' && me.plan !== 'free') {
        audit(me.id, 'credits.spent', { kind, amount, metered: false })
        return send(res, 200, { user: publicUser(me) })
      }
      const result = withTransaction(() => {
        const col = BALANCE_COLUMN[kind]
        const bal = db.prepare(`SELECT ${col} AS bal FROM users WHERE id = ?`).get(me.id).bal
        if (bal < amount) {
          const err = new Error(`Not enough ${kind} credits on this plan.`)
          err.status = 402; err.code = 'insufficient_credits'; throw err
        }
        adjust(me.id, kind, -amount, `spend_${kind}`, 'spend', kind)
        audit(me.id, 'credits.spent', { kind, amount, metered: true })
        return db.prepare('SELECT * FROM users WHERE id = ?').get(me.id)
      })
      return send(res, 200, { user: publicUser(result) })
    }

    if (req.method === 'POST' && path === '/v1/projects') {
      const type = String(body.type || 'video')
      const title = String(body.title || 'Untitled').slice(0, 240)
      const id = randomUUID()
      db.prepare('INSERT INTO projects (id, user_id, type, title, payload, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, me.id, type, title, JSON.stringify(body.payload ?? {}), now())
      return send(res, 201, { id, type, title, createdAt: now() })
    }

    if (req.method === 'GET' && path === '/v1/projects') {
      const rows = db.prepare('SELECT id, type, title, payload, created_at FROM projects WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').all(me.id)
      return send(res, 200, { projects: rows.map(r => ({ id: r.id, type: r.type, title: r.title, payload: safeJson(r.payload, {}), createdAt: r.created_at })) })
    }

    const jobMatch = path.match(/^\/v1\/jobs(?:\/([^/]+))?$/)
    if (jobMatch) {
      if (req.method === 'POST' && path === '/v1/jobs') {
        const type = String(body.type || 'video_render')
        const chargeKind = CHARGE_KIND[type]
        if (!chargeKind) return send(res, 422, { error: 'unsupported_job', message: `Job type "${type}" is not available yet.` })
        const input = (body.input && typeof body.input === 'object') ? body.input : {}
        const result = withTransaction(() => {
          const col = BALANCE_COLUMN[chargeKind]
          const fresh = db.prepare(`SELECT ${col} AS bal FROM users WHERE id = ?`).get(me.id)
          if (fresh.bal < 1) {
            const err = new Error(`Not enough ${chargeKind} credits on this plan.`)
            err.status = 402; err.code = 'insufficient_credits'; throw err
          }
          const id = randomUUID()
          db.prepare('INSERT INTO jobs (id, user_id, project_id, type, status, stage, progress, input, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            .run(id, me.id, body.projectId || null, type, 'queued', JOB_STAGES[type][0], 5, JSON.stringify(input), now(), now())
          adjust(me.id, chargeKind, -1, 'job_charge', 'job', id)
          audit(me.id, 'job.created', { jobId: id, type })
          return db.prepare('SELECT * FROM jobs WHERE id = ?').get(id)
        })
        return send(res, 201, { job: jobView(result) })
      }
      if (req.method === 'GET' && !jobMatch[1]) {
        const rows = db.prepare('SELECT * FROM jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(me.id)
        return send(res, 200, { jobs: rows.map(jobView) })
      }
      if (req.method === 'GET' && jobMatch[1]) {
        const job = db.prepare('SELECT * FROM jobs WHERE id = ? AND user_id = ?').get(jobMatch[1], me.id)
        if (!job) return send(res, 404, { error: 'not_found', message: 'Job not found.' })
        return send(res, 200, { job: jobView(job) })
      }
    }

    // Authenticated password change (clears the forced-change flag; other
    // sessions are revoked, the current one survives).
    if (req.method === 'POST' && path === '/v1/me/password') {
      const current = String(body.currentPassword || '')
      const next = String(body.newPassword || '')
      if (next.length < 8) return send(res, 422, { error: 'weak_password', message: 'New password must be at least 8 characters.' })
      const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(me.id)
      const ok = timingSafeEqual(Buffer.from(hashPassword(current, fresh.salt)), Buffer.from(fresh.password_hash))
      if (!ok) return send(res, 401, { error: 'invalid_current', message: 'Current password is incorrect.' })
      const salt = randomBytes(16).toString('hex')
      const currentToken = (req.headers.authorization || '').replace(/^Bearer\s*/, '')
      withTransaction(() => {
        db.prepare('UPDATE users SET password_hash = ?, salt = ?, password_is_default = 0 WHERE id = ?').run(hashPassword(next, salt), salt, me.id)
        db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(me.id, sha(currentToken))
        audit(me.id, 'password.changed', {})
      })
      return send(res, 200, { user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(me.id)) })
    }

    // -- admin user management (owner role only) ----------------------------
    const adminUsersMatch = path.match(/^\/v1\/admin\/users(?:\/([^/]+)(?:\/(role|password))?)?$/)
    if (adminUsersMatch && req.method === 'GET' && !adminUsersMatch[1]) {
      if (me.role !== 'admin') return send(res, 403, { error: 'admin_required', message: 'Only the workspace owner can manage users.' })
      const rows = db.prepare('SELECT * FROM users ORDER BY created_at ASC LIMIT 500').all()
      return send(res, 200, {
        users: rows.map(u => ({
          id: u.id, name: u.name, email: u.email, role: u.role ?? 'user', plan: u.plan,
          mustChangePassword: u.password_is_default === 1, createdAt: u.created_at,
          usage: { videosLeft: u.videos_left, coachCredits: u.coach_credits, images: u.images_left, trendSearches: u.trend_searches_left, websiteBuilds: u.website_builds_left, minutes: u.minutes_used, productsLeft: u.products_left ?? 0 },
        })),
      })
    }
    if (adminUsersMatch && req.method === 'POST' && adminUsersMatch[1]) {
      if (me.role !== 'admin') return send(res, 403, { error: 'admin_required', message: 'Only the workspace owner can manage users.' })
      const targetId = adminUsersMatch[1]
      const action = adminUsersMatch[2] || 'plan'
      if (action !== 'plan') {
        const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId)
        if (!target) return send(res, 404, { error: 'not_found', message: 'User not found.' })
        if (action === 'role') {
          const role = String(body.role || '')
          if (!['user', 'admin'].includes(role)) return send(res, 422, { error: 'invalid_role', message: 'Role must be user or admin.' })
          if (target.id === me.id && role !== 'admin') return send(res, 400, { error: 'cannot_demote_self', message: 'You cannot demote your own account.' })
          db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, targetId)
          audit(me.id, 'admin.role_changed', { userId: targetId, role })
          return send(res, 200, { user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(targetId)) })
        }
        if (action === 'password') {
          const next = String(body.newPassword || '')
          if (next.length < 8) return send(res, 422, { error: 'weak_password', message: 'New password must be at least 8 characters.' })
          const salt = randomBytes(16).toString('hex')
          withTransaction(() => {
            db.prepare('UPDATE users SET password_hash = ?, salt = ?, password_is_default = 0 WHERE id = ?').run(hashPassword(next, salt), salt, targetId)
            db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId)
            audit(me.id, 'admin.password_reset', { userId: targetId })
          })
          return send(res, 200, { ok: true })
        }
      }
    }
    if (adminUsersMatch && req.method === 'DELETE' && adminUsersMatch[1]) {
      if (me.role !== 'admin') return send(res, 403, { error: 'admin_required', message: 'Only the workspace owner can manage users.' })
      const target = db.prepare('SELECT * FROM users WHERE id = ?').get(adminUsersMatch[1])
      if (!target) return send(res, 404, { error: 'not_found', message: 'User not found.' })
      if (target.id === me.id) return send(res, 400, { error: 'cannot_delete_self', message: 'You cannot delete your own account.' })
      if (target.role === 'admin' && db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c <= 1) {
        return send(res, 400, { error: 'last_admin', message: 'Cannot delete the last admin account.' })
      }
      withTransaction(() => {
        audit(me.id, 'admin.user_deleted', { userId: target.id, email: target.email })
        db.prepare('DELETE FROM users WHERE id = ?').run(target.id)
      })
      return send(res, 200, { ok: true })
    }

    // -- research data (live YouTube cache, sample fallback) ------------------
    if (req.method === 'GET' && path === '/v1/research/trends') {
      const topic = String(url.searchParams.get('topic') || '').trim()
      if (!topic) return send(res, 422, { error: 'invalid_topic', message: 'topic query param is required.' })
      const data = await research.getTopic(topic)
      if (!data) return send(res, 200, { source: 'sample', topic, updatedAt: null })
      return send(res, 200, { ...data, topic })
    }
    if (req.method === 'GET' && path === '/v1/research/channels') {
      const q = String(url.searchParams.get('q') || 'faceless youtube channels').trim()
      const data = await research.getChannels(q)
      if (!data) return send(res, 200, { source: 'sample', q, channels: [], updatedAt: null })
      return send(res, 200, { ...data, q })
    }
    if (req.method === 'GET' && path === '/v1/admin/research/status') {
      if (me.role !== 'admin') return send(res, 403, { error: 'admin_required', message: 'Only the workspace owner can view research status.' })
      return send(res, 200, research.status())
    }
    if (req.method === 'POST' && path === '/v1/admin/research/refresh') {
      if (me.role !== 'admin') return send(res, 403, { error: 'admin_required', message: 'Only the workspace owner can refresh research data.' })
      const topic = String(body.topic || '').trim()
      if (topic) {
        const r = await research.refreshTopic(topic)
        return send(res, 200, { refreshed: r && !r.skipped ? 1 : 0, skipped: r?.skipped || null, topic })
      }
      const r = await research.refreshAll(RESEARCH_TOPICS)
      return send(res, 200, { refreshed: r.refreshed, errors: r.errors })
    }

    // -- autopilot publishing queue (Premium/Ultimate entitlement) ----------
    const schedMatch = path.match(/^\/v1\/autopilot\/schedules(?:\/([^/]+)\/cancel)?$/)
    if (schedMatch) {
      if (req.method === 'GET' && !schedMatch[1]) {
        const rows = db.prepare('SELECT * FROM schedules WHERE user_id = ? ORDER BY scheduled_at ASC LIMIT 100').all(me.id)
        return send(res, 200, { schedules: rows.map(scheduleView) })
      }
      if (req.method === 'POST' && !schedMatch[1]) {
        if (!['premium', 'ultimate'].includes(me.plan)) {
          return send(res, 403, { error: 'plan_required', required: 'premium', message: 'Autopilot is included on Premium and Ultimate.' })
        }
        const title = String(body.title || '').trim().slice(0, 200)
        const platform = String(body.platform || 'youtube')
        const scheduledAt = Number(body.scheduledAt)
        if (!title || !['youtube', 'instagram'].includes(platform) || !Number.isFinite(scheduledAt) || scheduledAt <= 0) {
          return send(res, 422, { error: 'invalid_schedule', message: 'Title, a valid platform and a scheduled time are required.' })
        }
        const id = randomUUID()
        const at = Math.round(scheduledAt)
        db.prepare('INSERT INTO schedules (id, user_id, title, platform, scheduled_at, status, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(id, me.id, title, platform, at, 'scheduled', JSON.stringify(body.payload ?? {}).slice(0, 4000), now(), now())
        audit(me.id, 'autopilot.scheduled', { scheduleId: id, platform, scheduledAt: at })
        return send(res, 201, { schedule: scheduleView(db.prepare('SELECT * FROM schedules WHERE id = ?').get(id)) })
      }
      if (req.method === 'POST' && schedMatch[1]) {
        const row = db.prepare('SELECT * FROM schedules WHERE id = ? AND user_id = ?').get(schedMatch[1], me.id)
        if (!row) return send(res, 404, { error: 'not_found', message: 'Scheduled publish not found.' })
        if (row.status === 'scheduled') {
          db.prepare("UPDATE schedules SET status='cancelled', updated_at=? WHERE id=?").run(now(), row.id)
          audit(me.id, 'autopilot.cancelled', { scheduleId: row.id })
        }
        return send(res, 200, { schedule: scheduleView(db.prepare('SELECT * FROM schedules WHERE id = ?').get(row.id)) })
      }
    }

    return send(res, 404, { error: 'not_found', message: `No route for ${req.method} ${path}` })
  } catch (err) {
    const status = err.status || 500
    if (status >= 500) console.error('[api]', err)
    return send(res, status, { error: err.code || 'server_error', message: err.message || 'Server error' })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`MakerLab API listening on http://${HOST}:${PORT}  (db: ${DB_PATH})`)
  console.log(existsSync(DIST_DIR) ? `[spa] serving built app from ${DIST_DIR}` : '[spa] no dist/ found — run `npm run build` for production serving (dev uses Vite)')
})
