# Director's plan

The prototype has breadth (19 routes). What decides whether it becomes a business is legibility,
depth on three flows, and a backend you own. This file records the plan and what is already done.

## Done — Week 1: legibility + upgrade page

| Item | Where |
|---|---|
| Design tokens, 12px floor, AA palette, focus rings, skip link, reduced motion | `app/src/index.css` |
| UI kit rebuilt around 44px targets and readable type | `app/src/components/ui.tsx` |
| Shell: 12px group labels, 40px nav rows, accessible toasts, skip link | `app/src/components/Shell.tsx` |
| Outcome-led pricing, capacity table, real output previews, testimonials, FAQ, sticky CTA | `app/src/pages/Pricing.tsx` |
| Living style guide with live contrast ratios | `app/src/pages/StyleGuide.tsx` (`/styleguide`) |
| Reading comfort: 100/110/120% text, higher contrast, reduced motion | `/settings → Appearance` |
| Automated gate: font floor, AA contrast, 24px targets, placeholders, overflow | `app/scripts/a11y.mjs` (`npm run check:a11y`) |
| Error boundary so a bad render never blanks the app | `app/src/components/ErrorBoundary.tsx` |
| Owner console: brand, prices, limits, tool flags, announcements | `app/src/pages/Admin.tsx` (`/admin`) |

Current result: **19/19 routes pass** at 1366px, at 390px with 120% text, and in high contrast.

Run it:

```bash
cd app
npm run dev
# separate terminal
A11Y_URL=http://localhost:5173 npm run check:a11y
```

## Ownership: three layers of control

**1. Product surface — yours in code.** Routes, copy, generators, plan catalog, design tokens. Rename,
reprice or re-theme by editing files, or from the console (below).

**2. Runtime controls — `/admin`.** Brand (name, tagline, accent, support email), plan prices, free
limits, per-tool `Live / Preview / Off` flags, announcement banner, plan switching and credit grants.
Persisted in the demo store; in production these become database rows behind an owner role.

**3. Infrastructure — yours once the backend exists.** Database, object storage, model provider keys,
domain, email, payments, analytics, backups and uptime. Until then there is no server to control —
state lives in the browser.

Locked on purpose: type scale, contrast floor, focus rings and target sizes. They are enforced by
`check:a11y` rather than exposed as settings, so nobody can accidentally make the product unreadable.

## Week 2 — backend skeleton (you own it)

**Phase 1 shipped** (`app/server/index.mjs`, see `app/BACKEND.md`): zero-dependency
Node server — scrypt auth + bearer sessions, SQLite, projects, jobs with stage
progression, and an append-only credit ledger enforced server-side. The SPA uses
it automatically when running (`npm run server` + `npm run dev`; Vite proxies
`/v1`), and falls back to local demo mode when it is not. Verified: `npm run test:api`
(37 checks) and an in-browser login → Video Maker render → server ledger charge.
Seeded demo user: `trustgateconcept@gmail.com / demo1234`.

Deferred until necessary (owner decision): the full ownership/admin program,
Postgres/Redis, object storage, provider adapters and Stripe — in that order,
when real usage demands each one. Target architecture remains:

```
React SPA ──► API (TypeScript + Hono or Fastify, Zod, OpenAPI)
                ├─ Postgres 16 + Drizzle
                ├─ Redis + BullMQ (render/generation queue)
                ├─ S3-compatible storage (Cloudflare R2 or self-hosted MinIO)
                ├─ Workers: ffmpeg (render), TTS, image, LLM
                ├─ Provider adapters: OpenAI │ Anthropic │ Gemini │ ElevenLabs │ fal
                ├─ Stripe webhooks → entitlements
                └─ OpenTelemetry + Sentry
```

**Non-negotiables**

- Secrets in env/Doppler, never in the repo.
- Append-only `usage_events` and `credit_ledger`. Never mutable counters. Check entitlement at job
  creation, refund atomically on failure.
- Per-user object prefixes and signed URLs.
- Webhook signature verification, per-plan rate limits, log redaction, account deletion, PITR backups.

**Schema essentials**

`users, sessions, orgs, members, invites, plans, prices, subscriptions, entitlements, projects,
assets, jobs, usage_events, credit_ledger, api_keys, webhook_events, audit_log`

**API surface**

- `POST /v1/projects`, `GET /v1/projects`
- `POST /v1/jobs`, `GET /v1/jobs/:id`, `GET /v1/jobs/:id/events` (SSE)
- `POST /v1/uploads/sign`
- `POST /v1/billing/checkout`, `POST /webhooks/stripe`
- `GET /v1/me/usage`, `POST /v1/api-keys`

**Job model**

`queued → scripting → voicing → imaging → assembling → encoding → done`, with stage, progress,
cost_cents, provider, error and an idempotency key.

**Hosting for maximum control**

One Hetzner/DigitalOcean VPS, Docker Compose (API, worker, Postgres, Redis, MinIO, Caddy TLS),
restic backups to R2/B2, GitHub Actions deploy with health checks and rollback. €20–40/month.
Move to Fly/Railway only when traffic demands it.

**Migration order from the current localStorage mock**

1. Postgres + Drizzle + Better Auth; port user/plan/history into `users`/`projects`.
2. `/v1/projects` and `/v1/jobs` with mocked workers; SPA reads from the API, localStorage keeps only draft UI state.
3. First real pipeline: script → image → TTS, metered, with a visible credits ledger.
4. Real render worker (ffmpeg or Remotion) + uploads to signed storage.
5. Stripe entitlements + webhooks; then Autopilot publishing behind Premium.

## What goes in each tier

Sell capacity, output quality and outcomes — not page counts.

**Primary persona (decided 14 Dec 2026): Affiliate Marketers.** Every hero flow and tier
decision is judged by one test — does this help an affiliate marketer find a promotable offer,
produce promo content fast, and turn attention into sales? Drill-down order is chosen against
that persona together with the owner.

| Tier | Job to be done | What they get |
|---|---|---|
| **Free** | Prove it works | 12 videos (two per format), watermark, 720p, 20 research searches, 40 coach credits, unlimited outlines **without export** |
| **Pro** $44 / $249yr | First real channel + first product | 80 render min, 1080p, no watermark, 100 images, PDF/ePub export, full research suite |
| **Premium** $79 / $479yr | Publish without touching it | Autopilot + YouTube connect, avatars, whiteboard, priority queue, brand kit, 3 seats |
| **Ultimate** $149 / $899yr | Agency output | Team seats (10), 4K, API/MCP access, commercial licence, highest concurrency, support |

**Paywall triggers, in order of conversion power**

1. **At export** — “Your video is ready. Remove the watermark and download 1080p → Pro.”
2. **At 80% of a limit** — inline banner with one-click top-up, not a surprise wall.
3. **After first success** — “You made this in four minutes. Autopilot does it weekly.”
4. **At a locked tool** — show the output blurred, then offer the upgrade. Never a dead end.
5. **At exhaustion** — credit packs: HD, image, avatar, coach, 3D.

**Upgrade page anatomy** (implemented on `/pricing`): annual defaulted with the saving in currency,
outcome line per tier, visually raised recommended tier, capacity table, what stays on Free, real
outputs, two-line testimonials, five-question FAQ, money-back line, sticky CTA, local currency + tax.

Still required before charging: user-visible metering **before** the limit, a 7-day trial that grants
one HD render (not unlimited), and a real cancellation/downgrade path.

## Week 3–4 — depth, then billing

| Week | Focus | Exit criteria |
|---|---|---|
| 3 | Real generation: script + images + TTS, metered, cost per job | A real 60-second video end-to-end under a cost cap |
| 4 | Billing entitlements, export gating, Autopilot publish, hardening | Pay → entitlement → gate opens → cancel → downgrade works |

## Cut or defer

Ad Library, Competitor Analyzer, 3D/avatar and team seats need data sources or media pipelines that
do not exist yet. Keep the routes, label them **Preview**, and spend the time on video, research and
product export instead.
