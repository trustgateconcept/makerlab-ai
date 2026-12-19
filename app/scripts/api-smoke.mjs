// Phase-1 API smoke test. Requires the server:  npm run server
// Usage:  npm run test:api   (API_URL=http://localhost:8787 by default)

const BASE = (process.env.API_URL || 'http://localhost:8787').replace(/\/$/, '')
const stamp = Date.now()
const email = `smoke-${stamp}@example.com`
let failures = 0

const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`)
  if (!cond) failures++
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json = {}
  try { json = text ? JSON.parse(text) : {} } catch { /* keep {} */ }
  return { status: res.status, json }
}

async function pollJob(token, id, { timeoutMs = 30000 } = {}) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    const { json } = await call('GET', `/v1/jobs/${id}`, { token })
    if (json.job?.status === 'done' || json.job?.status === 'failed' || json.job?.status === 'error') return json.job
    await new Promise(r => setTimeout(r, 400))
  }
  throw new Error(`job ${id} did not finish within ${timeoutMs}ms`)
}

async function pollSchedule(token, id, timeoutMs = 25000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    const { json } = await call('GET', '/v1/autopilot/schedules', { token })
    const s = json.schedules?.find(x => x.id === id)
    if (s && (s.status === 'published' || s.status === 'cancelled' || s.status === 'failed')) return s
    await new Promise(r => setTimeout(r, 500))
  }
  return null
}

const health = await call('GET', '/health')
check('health endpoint', health.status === 200 && health.json.ok === true)

const unauth = await call('GET', '/v1/me')
check('unauthenticated /v1/me is 401', unauth.status === 401)

const reg = await call('POST', '/v1/auth/register', { body: { name: 'Smoke Tester', email, password: 'smoke-pass-123' } })
check('register creates account', reg.status === 201 && !!reg.json.token, `status ${reg.status}`)
let token = reg.json.token
check('free grant: 12 videos / 40 coach credits', reg.json.user?.usage?.videosLeft === 12 && reg.json.user?.usage?.coachCredits === 40)

const dup = await call('POST', '/v1/auth/register', { body: { name: 'Dup', email, password: 'smoke-pass-123' } })
check('duplicate email rejected (409)', dup.status === 409)

const badLogin = await call('POST', '/v1/auth/login', { body: { email, password: 'wrong-password' } })
check('wrong password rejected (401)', badLogin.status === 401)

const login = await call('POST', '/v1/auth/login', { body: { email, password: 'smoke-pass-123' } })
check('login works', login.status === 200 && !!login.json.token)

// Authenticated password change (ERP-style email auth): rotate, old dies, new works.
const changedPw = await call('POST', '/v1/me/password', { token, body: { currentPassword: 'smoke-pass-123', newPassword: 'smoke-new-pass-456' } })
check('change password works', changedPw.status === 200, `status ${changedPw.status}`)
const oldLogin = await call('POST', '/v1/auth/login', { body: { email, password: 'smoke-pass-123' } })
check('old password rejected after change', oldLogin.status === 401, `status ${oldLogin.status}`)
const newLogin = await call('POST', '/v1/auth/login', { body: { email, password: 'smoke-new-pass-456' } })
check('new password signs in', newLogin.status === 200 && !!newLogin.json.token)
if (newLogin.json.token) token = newLogin.json.token

const proj = await call('POST', '/v1/projects', { token, body: { type: 'video', title: 'Smoke project', payload: { topic: 'deep sea smoke test' } } })
check('project created', proj.status === 201 && !!proj.json.id)

const job = await call('POST', '/v1/jobs', { token, body: { type: 'video_render', projectId: proj.json.id, input: { topic: 'deep sea smoke test' } } })
check('video job queued', job.status === 201 && job.json.job?.status === 'queued', `status ${job.status}`)

const before = (await call('GET', '/v1/me/usage', { token })).json
check('job charge deducted server-side (12 -> 11)', before.user?.usage?.videosLeft === 11, `videosLeft=${before.user?.usage?.videosLeft}`)
check('ledger records the charge', before.ledger?.some(l => l.reason === 'job_charge' && l.delta === -1))

const done = await pollJob(token, job.json.job.id)
check('job completes through stages', done.status === 'done' && done.progress === 100 && done.stage === 'done', `stage=${done.stage} progress=${done.progress}`)

const failJob = await call('POST', '/v1/jobs', { token, body: { type: 'video_render', input: { topic: '__FAIL__ smoke' } } })
const failed = await pollJob(token, failJob.json.job.id)
check('failing job ends failed', failed.status === 'failed', `status=${failed.status}`)
const after = (await call('GET', '/v1/me/usage', { token })).json
check('failure refunds the credit (charge -1 then refund +1, net still 11)', after.user?.usage?.videosLeft === 11, `videosLeft=${after.user?.usage?.videosLeft}`)
check('ledger records refund', after.ledger?.some(l => l.reason === 'job_refund' && l.delta === 1))

// Server-metered trend spend (Hero 1): charge, ledger row, drain to 402.
const spend1 = await call('POST', '/v1/me/spend', { token, body: { kind: 'trend', amount: 1 } })
check('trend spend accepted (20 -> 19)', spend1.status === 200 && spend1.json.user?.usage?.trendSearches === 19, `trendSearches=${spend1.json.user?.usage?.trendSearches}`)
const spendLedger = (await call('GET', '/v1/me/usage', { token })).json
check('spend recorded in ledger', spendLedger.ledger?.some(l => l.reason === 'spend_trend' && l.delta === -1 && l.kind === 'trend'))
let drained = spend1
for (let i = 0; i < 30 && drained.status === 200; i++) {
  drained = await call('POST', '/v1/me/spend', { token, body: { kind: 'trend', amount: 1 } })
}
check('trend credits exhaust with 402', drained.status === 402 && drained.json.error === 'insufficient_credits', `status ${drained.status}`)

// Paywall at export (Hero 3): Free has 0 product credits.
const freeExport = await call('POST', '/v1/jobs', { token, body: { type: 'product_export', input: { title: 'Free Guide' } } })
check('free product export blocked with 402', freeExport.status === 402 && freeExport.json.error === 'insufficient_credits', `status ${freeExport.status}`)

// Privilege model (owner decision): plans are admin-granted only. A regular
// user cannot self-upgrade; the seeded owner (victor@) is admin and grants via
// /v1/admin/users/:id/plan.
const selfUp = await call('POST', '/v1/me/plan', { token, body: { plan: 'ultimate' } })
check('non-admin self-upgrade blocked 403', selfUp.status === 403 && selfUp.json.error === 'admin_required', `status ${selfUp.status}`)
const adminLogin = await call('POST', '/v1/auth/login', { body: { email: 'trustgateconcept@gmail.com', password: process.env.SMOKE_OWNER_PASSWORD || 'demo1234' } })
check('owner admin login', adminLogin.status === 200 && adminLogin.json.user?.role === 'admin', `role=${adminLogin.json.user?.role}`)
const upgraded = await call('POST', `/v1/admin/users/${reg.json.user.id}/plan`, { token: adminLogin.json.token, body: { plan: 'pro' } })
check('plan switch to pro raises balances', upgraded.json.user?.usage?.videosLeft >= 80, `videosLeft=${upgraded.json.user?.usage?.videosLeft}`)

// Pro product export (Hero 3): granted 25, charged 1, completes packaging.
const prodJob = await call('POST', '/v1/jobs', { token, body: { type: 'product_export', input: { title: 'Smoke Guide', kind: 'Ebook', format: 'pdf', chapters: 7 } } })
check('product export job queued on pro', prodJob.status === 201 && prodJob.json.job?.type === 'product_export', `status ${prodJob.status}`)
const prodDone = prodJob.json.job ? await pollJob(token, prodJob.json.job.id) : null
check('product job completes through packaging', prodDone?.status === 'done' && prodDone?.stage === 'done', `stage=${prodDone?.stage}`)
const prodUsage = (await call('GET', '/v1/me/usage', { token })).json
check('product credit charged in ledger (50 -> 49)', prodUsage.user?.usage?.productsLeft === 49 && prodUsage.ledger?.some(l => l.reason === 'job_charge' && l.kind === 'product' && l.delta === -1), `productsLeft=${prodUsage.user?.usage?.productsLeft}`)

// Autopilot entitlement + lifecycle (Hero 4): Pro blocked, Premium publishes when due.
const schedBlocked = await call('POST', '/v1/autopilot/schedules', { token, body: { title: 'Smoke publish', platform: 'youtube', scheduledAt: Date.now() + 60000 } })
check('non-premium schedule blocked with 403', schedBlocked.status === 403 && schedBlocked.json.error === 'plan_required', `status ${schedBlocked.status}`)
const toPremium = await call('POST', `/v1/admin/users/${reg.json.user.id}/plan`, { token: adminLogin.json.token, body: { plan: 'premium' } })
check('premium plan applied', toPremium.json.user?.plan === 'premium')
const sched = await call('POST', '/v1/autopilot/schedules', { token, body: { title: 'Smoke publish', platform: 'youtube', scheduledAt: Date.now() + 60000, payload: { hook: 'test hook' } } })
check('premium schedule created', sched.status === 201 && sched.json.schedule?.status === 'scheduled', `status ${sched.status}`)
const schedList = await call('GET', '/v1/autopilot/schedules', { token })
check('schedule listed', schedList.json.schedules?.some(s => s.id === sched.json.schedule.id))
const schedCancel = await call('POST', `/v1/autopilot/schedules/${sched.json.schedule.id}/cancel`, { token })
check('schedule cancelled', schedCancel.json.schedule?.status === 'cancelled')
const sched2 = await call('POST', '/v1/autopilot/schedules', { token, body: { title: 'Smoke publish 2', platform: 'instagram', scheduledAt: Date.now() + 800 } })
check('second schedule created', sched2.status === 201)
const pub = sched2.json.schedule ? await pollSchedule(token, sched2.json.schedule.id) : null
check('schedule auto-publishes when due', pub?.status === 'published' && !!pub.publishedAt, `status ${pub?.status}`)

// Forgot/reset by email code: generic 200 always; bogus code rejected.
const forgot = await call('POST', '/v1/auth/forgot', { body: { email } })
check('forgot-password returns generic 200', forgot.status === 200 && forgot.json.ok === true, `status ${forgot.status}`)
const badReset = await call('POST', '/v1/auth/reset', { body: { email, code: '000000', newPassword: 'whatever-123' } })
check('bogus reset code rejected 400', badReset.status === 400 && badReset.json.error === 'invalid_code', `status ${badReset.status}`)

// Admin user management (P0): owner lists/grants/deletes; regular users blocked.
const adminList = await call('GET', '/v1/admin/users', { token: adminLogin.json.token })
check('admin lists users', adminList.status === 200 && adminList.json.users?.some(u => u.email === email))
const noAdminList = await call('GET', '/v1/admin/users', { token })
check('non-admin user list blocked 403', noAdminList.status === 403, `status ${noAdminList.status}`)
const tempReg = await call('POST', '/v1/auth/register', { body: { name: 'Temp Delete', email: `tempdel-${stamp}@example.com`, password: 'temp-pass-123' } })
const tempDel = await call('DELETE', `/v1/admin/users/${tempReg.json.user.id}`, { token: adminLogin.json.token })
check('admin deletes user', tempDel.status === 200, `status ${tempDel.status}`)
const tempLogin = await call('POST', '/v1/auth/login', { body: { email: `tempdel-${stamp}@example.com`, password: 'temp-pass-123' } })
check('deleted user cannot sign in', tempLogin.status === 401, `status ${tempLogin.status}`)

// Research (P1): sample fallback without a key/cache, admin refresh skips,
// status is owner-only.
const researchSample = await call('GET', `/v1/research/trends?topic=smoke-unique-${stamp}`, { token })
check('research trends sample fallback', researchSample.status === 200 && researchSample.json.source === 'sample', `source=${researchSample.json.source}`)
const researchRefresh = await call('POST', '/v1/admin/research/refresh', { token: adminLogin.json.token, body: { topic: `smoke-unique-${stamp}` } })
check('admin research refresh skips without API key', researchRefresh.status === 200 && researchRefresh.json.refreshed === 0 && researchRefresh.json.skipped === 'no_api_key', `refreshed=${researchRefresh.json.refreshed}`)
const researchStatusBlocked = await call('GET', '/v1/admin/research/status', { token })
check('non-admin research status blocked 403', researchStatusBlocked.status === 403, `status ${researchStatusBlocked.status}`)

// Auth rate limiting: repeated failed logins from one IP must hit 429 (last,
// after every other login-dependent check has run).
let rateLimitedHit = false
for (let i = 0; i < 15 && !rateLimitedHit; i++) {
  const attempt = await call('POST', '/v1/auth/login', { body: { email, password: 'wrong-pass-999' } })
  if (attempt.status === 429) rateLimitedHit = true
}
check('auth rate limiting kicks in (429)', rateLimitedHit)

const projects = await call('GET', '/v1/projects', { token })
check('projects list returns the project', projects.json.projects?.some(p => p.id === proj.json.id))

console.log(failures ? `\nFAIL: ${failures} check(s) failed` : '\nPASS: API smoke test — auth, ledger, jobs, refund and plan grant all verified.')
process.exit(failures ? 1 : 0)
