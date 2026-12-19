# NichePilot Lab — Build Playbook

What has been built, how the pipelines connect, how to run and extend every part,
and — honestly — what is real versus simulated. Companion docs: `README.md`
(product summary), `app/BACKEND.md` (Phase-1 server notes), `ROADMAP.md` (sequencing
and deferred work).

---

## 1. The whole pipeline on one page

```
┌──────────────────────────── BROWSER ────────────────────────────┐
│  React SPA (Vite, :5199 dev / built dist in production)          │
│  src/pages/*  routes · src/components/*  Shell + UI kit          │
│  src/lib/store.tsx  session state, usage cache, toasts, config   │
│  src/lib/api.ts     token storage + fetch client                 │
└───────┬─────────────────────────────────────────────▲───────────┘
        │  fetch('/v1/...')  (same origin in dev)     │  JSON
        ▼                                             │
┌─ Vite dev proxy ────────────────────────────────────────────┐
│  /v1  and  /health  →  http://localhost:8787                 │
└──────────────────────┬────────────────────────────────────────┘
                       ▼
┌──────────────────── API SERVER (Node ≥22, zero deps) ──────────┐
│  app/server/index.mjs                                          │
│   auth (scrypt + bearer sessions) · projects · jobs · plans    │
│   ├─► SQLite  server/data/makerlab.db                         │
│   │     users · sessions · projects · jobs                    │
│   │     credit_ledger (append-only) · audit_log               │
│   └─► in-process tick worker (JOB_TICK_MS, default 700)       │
│         queued → scripting → voicing → imaging                │
│                  → assembling → encoding → done | failed      │
└────────────────────────────────────────────────────────────────┘

Fallback path (no server running): the SPA detects the network failure and
uses local demo mode — state in localStorage (`makerlab-state-v1`). Same UI,
same screens, but balances are browser-held and self-attested.

Quality pipeline (runs alongside, gates every change):
  npm run build     → tsc -b + vite build        (typecheck + bundle)
  npm run check:a11y→ axe-core + custom rules    (12px floor, AA, 24px targets)
  npm run test:api  → live API smoke test        (46 checks, needs server up)
```

Ports: SPA dev `5199` (whatever Vite prints), API `8787`. The SPA never calls
`:8787` directly in dev — Vite proxies, so cookies/CORS/base-URL all stay trivial.
In production set `VITE_API_URL` to the API origin instead.

---

## 2. Repo map — what each file owns

```
app/
  src/
    App.tsx                 route table (20 routes incl. /admin, /styleguide)
    main.tsx                providers + ErrorBoundary mount
    index.css               design tokens, focus rings, scale/contrast/motion hooks
    lib/
      store.tsx             app state: user, usage, history, prefs, owner config,
                            toasts. API-first login; local demo fallback
      api.ts                fetch client, makerlab-token storage, ApiError vs
                            network-error distinction (drives fallback logic)
      config.ts             owner config shape + defaults (app/src/lib/config.ts)
      data.ts               plan catalog, formats, voices, seeded research data
      mock.ts               deterministic client-side generators (scripts, outlines)
    components/
      Shell.tsx             sidebar/header, plan-aware nav, banner, preview strip,
                            skip link, toasts
      ui.tsx                Button/Card/Badge/Field/Input/Tabs/Modal/Progress kit
      Upgrade.tsx           upgrade dialog + LockedFeature gate card
      FeatureGate.tsx       route-level Live/Preview/Off enforcement
      ErrorBoundary.tsx     last-resort error screen with reload/reset
    pages/
      Login.tsx             name/email/password → API register-on-first-login
      Dashboard.tsx         hero + tool tiles + recent creations
      VideoWizard.tsx       9-step wizard; step 8 render goes to the API when
                            a session token exists, else local mock render
      ImageMaker.tsx        prompt → grid (Pro-gated on Free)
      ProductMaker.tsx      ebook/planner/... outline editor (Pro)
      WebsiteMaker.tsx      Shopify theme builder w/ live preview
      FacelessFinder.tsx    channel research (seeded data)
      TrendFinder.tsx       Recharts interest chart + verdict
      StoreFinder.tsx       store table w/ modelled revenue
      ProductResearch.tsx   product/competitor analyzer
      AdLibrary.tsx         ad cards (default flag: Preview)
      PromptMaker.tsx       per-tool prompt builders
      Coach.tsx             chat w/ credit spend, canned domain answers
      Autopilot.tsx         Premium-gated queue/schedule/connections UI
      Pricing.tsx           outcome-led upgrade page (prices from owner config)
      Settings.tsx          profile, Appearance (theme/text/contrast/motion), usage, plan…
      History.tsx           cross-tool creation archive
      Tutorial.tsx          searchable guides
      StyleGuide.tsx        living design system w/ live contrast ratios
      Admin.tsx             owner console (/admin): brand, prices, limits,
                            tool flags, banner, plan switch, credit grants
  server/
    index.mjs               THE Phase-1 API (see §4–§6). Zero npm dependencies
    data/makerlab.db        SQLite state (git-ignored; created on first boot)
  scripts/
    a11y.mjs                legibility gate (Playwright-core + axe-core, Edge)
    api-smoke.mjs           API verification (46 checks)
  vite.config.ts            dev/preview proxy /v1 + /health → :8787
  BACKEND.md                server run notes + API surface
recon/FEATURES.md           feature map from the live reference product (research)
ROADMAP.md                  sequencing, tier contents, paywall triggers, deferrals
README.md                   product summary + owner-controls section
```

---

## 3. The pipelines

### 3.1 Auth pipeline

```
Login form (email + password, ≥8 chars)
  │
  ├─ API reachable ──► POST /v1/auth/login
  │                      ├─ 200 → store token (makerlab-token), apply
  │                      │          server user + balances to store
  │                      ├─ 401 → POST /v1/auth/register (first sign-in)
  │                      │          ├─ 201 → session issued, Free grant applied
  │                      │          └─ error → toast, stay signed out
  │                      │          (wrong password on a real account NEVER
  │                      │           falls through to local mode)
  └─ network error ──► local demo mode: any name/email signs in,
                       state in localStorage only
```

Server side: passwords scrypt-hashed with a per-user salt (`node:crypto`);
session tokens are 32-byte random values, stored SHA-256-hashed, 30-day expiry;
logout deletes the session row. Seeded demo user `trustgateconcept@gmail.com / demo1234`
is created on first boot (`SEED_DEMO=0` disables). Every login/failed-login is
written to `audit_log`.

### 3.2 Video job pipeline (the hero flow, end to end)

Client wizard steps (`src/pages/VideoWizard.tsx`): Format → Topic → Angle →
Voice → Script → Visuals → Captions → **Render** → Preview. Steps 1–7 are
client-side (script text from the deterministic generator in `lib/mock.ts`).
At Render, if a session token exists:

```
POST /v1/projects {type:'video', title, payload:{topic, format, style, …}}   (best-effort)
POST /v1/jobs     {type:'video_render', input:{topic, format, style, voice, music, …}}
  │
  ├─ balance check: videos_left < 1 → 402 insufficient_credits
  │     → wizard opens the Upgrade dialog (no local spend attempted)
  ├─ 201 job created (status queued, stage scripting, progress 5)
  │     + ledger row  job_charge  −1  (same transaction — atomic)
  │
  ├─ SPA polls GET /v1/jobs/:id every 600 ms, mirrors progress/stage to UI
  ├─ worker tick advances one stage per JOB_TICK_MS:
  │     scripting → voicing → imaging → assembling → encoding → done(100)
  ├─ done   → history entry added, store.syncMe() pulls fresh balances
  └─ failed (only when input.topic contains __FAIL__ — the test hook)
            → ledger refund +1 job_refund, toast explains, balances re-synced
```

No-token / unreachable-server path: the previous local mock render (interval
progress bar + local `spend('videosLeft')`). `/settings` and the sidebar always
show whichever balances are authoritative for the current mode.

### 3.3 Owner-config pipeline (runtime controls)

`/admin` edits `AppConfig` in the global store (brand, prices, Free limits,
per-tool `Live/Preview/Off`, announcement banner). Brand accent is written to
the `--color-brand*` CSS tokens so buttons, focus rings, badges, sidebar and
charts follow live. Prices flow into Pricing + the upgrade dialog. Flags flow
into `Shell` (nav visibility, PREVIEW chips) and `FeatureGate` (Off → holding
page; Preview → notice strip). **Scope honesty:** today this config persists in
browser localStorage — it is a product-surface control, not yet a server-side
one. Persisting it server-side is part of the deferred ownership program.

### 3.4 Quality gates (run before calling anything done)

| Gate | Command | Proves |
|---|---|---|
| Types + bundle | `npm run build` | `tsc -b` clean, production build succeeds |
| Lint | `npm run lint` | oxlint clean (1 known benign Fast-Refresh warning in `ui.tsx`) |
| Legibility | `npm run check:a11y` | 20/20 routes: no text <12px, AA contrast, ≥24px targets, placeholder contrast, no h-overflow — at 1366px, 390px+120% text, high-contrast |
| API | `npm run test:api` | 17 live checks: health, 401s, register/login, grants, charge, job lifecycle, refund, plan grant |

---

## 4. Data model (`server/data/makerlab.db`, SQLite)

| Table | Holds | Key rules |
|---|---|---|
| `users` | account + plan + balance columns | email unique (case-insensitive); balances are the fast read path |
| `sessions` | token hashes + expiry | server stores SHA-256 of the token, never the token |
| `projects` | user-owned work items (type, title, JSON payload) | always scoped to owner |
| `jobs` | type, status, stage, progress, input JSON, error, timestamps | `queued/running/done/failed`; input preserved for replay/debugging |
| `credit_ledger` | **append-only** money trail: kind, delta, balance_after, reason, ref | never updated/deleted; the proof behind every balance |
| `audit_log` | auth + plan + job lifecycle events | who/what/when for privileged-ish actions |

Balance invariant: `users.*_left/credits` columns and ledger rows are written
in **one transaction** (`adjust()` in `server/index.mjs`), so they cannot drift.
Free grant on register: 12 videos, 40 coach credits, 20 trend searches, 6 website
builds, 0 product exports (paywall at export). Paid-plan floors (demo endpoint):
80 videos, 1000 coach, 100 images, 50 product exports. (Doubled 17 Dec 2026.)

---

## 5. API reference

| Method · Route | Auth | Behaviour |
|---|---|---|
| `GET /health` `/v1/health` | public | `{ok, service, db, jobs:{status:count}}` |
| `POST /v1/auth/register` | public | `{name,email,password}` → 201 `{token,user}`; 409 duplicate; 422 validation |
| `POST /v1/me/password` | bearer | change password `{currentPassword,newPassword}` (clears forced-change flag; other sessions revoked) |
| `POST /v1/auth/forgot` · `/reset` | public | email-code reset: generic 200 always; code hashed, 15-min expiry; delivery via Resend when `RESEND_API_KEY` set, else dev-logged |
| `POST /v1/auth/login` | public | `{email,password}` → 200 `{token,user}`; 401 generic |
| `POST /v1/auth/logout` | bearer | revokes session → 204 |
| `GET /v1/me` | bearer | `{user:{…,usage:{…}}}` |
| `GET /v1/me/usage` | bearer | balances + last 50 ledger entries |
| `POST /v1/me/plan` | **admin only** | owner self-switch `{plan}` + paid floors + ledger grants (403 `admin_required` otherwise) |
| `POST /v1/admin/users/:id/plan` | **admin only** | owner grants any user's plan + floors (audited `admin.plan_granted`) |
| `POST /v1/projects` | bearer | `{type,title,payload}` → 201 |
| `GET /v1/projects` | bearer | own projects, newest first (max 100) |
| `POST /v1/jobs` | bearer | `{type:'video_render', input}` → 201 job; **402** if no video credit |
| `GET /v1/jobs` | bearer | own jobs, newest first (max 50) |
| `GET /v1/jobs/:id` | bearer + owner | single job (404 if not yours) |

Errors are JSON `{error, message}`; body limit 1 MB; CORS allows localhost origins.

---

## 6. Credits & plans — the rules as built

- **Charge at job creation, refund on failure.** Never charge on completion
  (a crash mid-render would strand the user), never leave a charge without a
  ledger row.
- **Only video renders are metered server-side today** (`kind:'video'`, cost 1).
  Coach/image/trend/website balances exist in the schema and ledger kinds but
  are decremented client-side in local demo mode; server metering for them is
  the next wiring step when their flows are hardened.
- **Tiers sell capacity, not pages:** Free proves the product (6 videos, one
  per format…); Pro adds minutes/HD/export; Premium adds Autopilot; Ultimate
  adds seats/API. Prices live in the owner config; entitlements are demo-set
  until Stripe webhooks become the only writer.
- **Limits clamping:** lowering a Free limit in `/admin` clamps accounts above
  the new ceiling (local mode) — server mode enforces on charge regardless.

---

## 7. Runbook

```bash
cd app
npm install          # once (SPA deps; server needs none)
npm run server       # terminal 1 → API :8787, seeds Victor on first boot
npm run dev          # terminal 2 → SPA (Vite prints its port, e.g. 5199)
```

| Task | How |
|---|---|
| Demo sign-in | `trustgateconcept@gmail.com` / `demo1234` on the login page |
| Verify backend | `npm run test:api` (server must be up) |
| Verify UI quality | `npm run check:a11y` (+ `A11Y_WIDTH=390 A11Y_SCALE=xlarge`, `A11Y_CONTRAST=high` variants) |
| Production build | `npm run build` then `npm run preview` |
| Reset everything | delete `server/data/makerlab.db*`; in-browser: Settings → reset demo data |
| Inspect the DB | any SQLite client on `server/data/makerlab.db` (WAL mode) |
| Change worker speed | `JOB_TICK_MS=200 npm run server` |
| No-seed mode | `SEED_DEMO=0 npm run server` |

Troubleshooting:

| Symptom | Cause / fix |
|---|---|
| Sign-in works but balances look “local” | server not running (or Vite proxy target down) → start `npm run server`; a wrong password never falls back, so reaching the dashboard with no token means local mode |
| `402` on render | server balance is 0 → owner-granted plan (admin console), or reset DB |
| Job stuck at a stage | worker ticks only while the server process lives; check `/health` job counts |
| Port 8787 busy | `PORT=8788 npm run server` and update the proxy in `vite.config.ts` |
| DB locked errors | WAL mode is on; ensure no second server process shares the file |

---

## 8. What is real vs simulated (no surprises)

| Piece | Status |
|---|---|
| Accounts, sessions, password hashing | **Real** |
| Credit ledger + server-side enforcement (video) | **Real** |
| Job lifecycle, progress, failure refund | **Real mechanism**, simulated stage work |
| Script text, scene images, voiceover, final MP4 | **Simulated** (deterministic client generators; GradientArt placeholders) |
| Research datasets (channels, trends, stores, ads) | **Seeded samples** in `lib/data.ts` |
| Coach answers | **Canned** domain responses client-side |
| Plan grants via admin endpoints | **Owner-only demo writer** (admin role required, audited) — replace with Stripe webhooks before charging |
| Owner console config | **Real controls, browser-persisted** (server persistence deferred) |
| Autopilot publishing, YouTube/Drive connections, exports | **UI + mocked actions** |
| Legibility/a11y enforcement | **Real**, automated on every verification run |

---

## 9. Extension playbooks

**Add a job type:** accept it in `POST /v1/jobs` validation → add its stages to
the tick switch → define its ledger `kind` + cost in `BALANCE_COLUMN` → poll it
from the page the same way VideoWizard polls. The charge/refund pattern copies as-is.

**Swap SQLite → Postgres:** replace the `node:sqlite` calls in `index.mjs` behind
the same route handlers (keep the route shapes and ledger semantics); add Drizzle
only when migrations/query shapes outgrow hand-written SQL. Nothing client-side changes.

**Make one stage real (e.g. TTS):** implement that tick branch with a provider
adapter (`{provider, cost_cents, render(input) → asset_ref}`), store the asset
reference on the job, keep the same stage/progress contract. Add per-job cost
capping before enabling it for free accounts.

**Add Stripe:** prices move to Stripe; checkout page → webhook
`checkout.session.completed` verifies signature → server writes plan +
ledger grants (and nothing else writes entitlements). `/v1/me/plan` is deleted
in the same change. Refund/cancel/dunning come from webhook events, audited.

**Deploy (when you're ready):** one VPS + Docker Compose (API, worker later,
Caddy for TLS) or any Node host with a persistent volume for the DB file;
reverse-proxy `/v1` to the API or set `VITE_API_URL`. Back up `makerlab.db`
(WAL-safe copy or `sqlite3 .backup`) — that file is currently the entire business.

---

## 10. Verification ledger (evidence, Dec 2026)

- `npm run test:api` → **46/46 PASS** (health, 401 unauth, register 201, Free grant 12/40, duplicate 409, wrong-password 401, login, password change + old-rejected + new-login, project create, job queued, server charge 12→11, ledger charge row, job done at 100%, `__FAIL__` job failed, refund nets balance back, trend spend 20→19 + ledger row + drain→402, free product export 402, Pro grant ≥80, pro product export done 50→49, non-premium schedule 403, premium schedule→cancelled, due schedule auto-published, non-admin self-upgrade→403, owner admin login+grant, forgot generic 200 + bogus reset 400, admin list/delete + non-admin blocked 403, auth rate-limit 429, research sample fallback + refresh skip + status 403, project list)
- Browser E2E (dev server + API): API login as Victor → password field present, token stored, sidebar shows server balances → wizard completed → job `done/100%`, ledger `job_charge −1` balance_after 5, UI re-synced to 5, zero console errors
- `npm run build` → clean (tsc + Vite; only the known chunk-size advisory)
- `npm run lint` → clean except pre-existing Fast-Refresh advisory in `ui.tsx`
- `npm run check:a11y` → **20/20 routes PASS** at 1366px default; also passed 390px @120% text and high-contrast variants
- Dark mode (Settings → Appearance → Theme, first-run follows OS scheme): gate extended (`A11Y_THEME=dark`) → **20/20 PASS** in dark desktop, dark 390px @120% text, and light regression; browser toggle persists across reload

---

## 11. Deferred until necessary (explicit decision log)

1. **Ownership/admin program** — platform roles, break-glass, approvals, full
   audit UI. Only when a second operator or real-money exposure exists.
2. **Postgres / Redis / object storage / queues** — when SQLite + in-process
   tick stops being enough (concurrency, multi-instance, large assets).
3. **Real media pipeline** — provider adapters for script/image/TTS/render,
   with per-job cost caps.
4. **Stripe billing** — checkout, webhooks-as-entitlement-writer, dunning.
5. **Depth work** — Ad Library / Competitor Analyzer / 3D+avatar / team seats
   stay `Preview` until their data sources exist; hero flows (video, research,
   product export) get depth first.

Next recommended milestone: deploy Phase 1 so real people can test it, then the
first real generation stage (TTS or images) inside the existing job contract.

**Decisions taken (14 Dec 2026)**

- **Primary persona: Affiliate Marketers.** The platform's job is to make them succeed hugely:
  find promotable offers/niches fast (Trend Finder, Faceless Finder, Store Finder), produce
  promo content at volume (Video Maker, Image Maker), and convert attention into clicks/sales
  (product pages, lead magnets, Autopilot). Hero-flow drill-downs are chosen against this
  persona, together with the owner, before any of them is deepened.
- **Dark mode shipped** (see §10 evidence) — part of the vision-friendly mandate.
- **Hero 1 shipped: "Promotable now" research** (Trend Finder + Faceless Finder, `src/lib/affiliate.ts`):
  deterministic affiliate-fit scoring from growth/interest/channel-supply, Promote/Test/Niche-down
  verdicts with reasons, seeded offer angles with payout bands, first-video hooks, channel fit bars +
  "Affiliate-ready" filter/sort, modal "Promote like this channel" panel cross-linked into Trend Finder.
  Trend searches are now server-metered (`POST /v1/me/spend`, ledger `spend_trend`, 402 at zero on Free)
  with local-mode fallback on Pages. Verified: smoke 20/20, a11y light+dark 20/20, in-browser spend E2E.
- **Hero 2 shipped: Video Maker for affiliates.** Trend Finder hooks are clickable and carry into the
  wizard (`?topic=&hook=` — hook becomes the video title, shown as a removable chip); finished renders
  show a **Promotion kit** on the Preview step: 3 title options, description with FTC-style affiliate
  disclosure + offer link slot (from the topic's top offer angle), pinned comment, and tags — each with
  copy-to-clipboard. The server job input records `promotion: {offerCategory, hook}` for traceability.
  Verified in-browser end-to-end (hook → script title → server render done → kit rendered; clipboard
  itself hangs in the embedded test browser, works in normal browsers).
- **Hero 3 shipped: product export with paywall at export.** Product Maker generation is now open to
  Free; **PDF/ePub export** is the gated moment — a server `product_export` job (stages outlining →
  writing → formatting → packaging) charges 1 product credit atomically (Free starts at 0 → 402 →
  upgrade dialog; Pro grants 25). On completion the client generates a **real file**: dependency-free
  PDF writer (`src/lib/pdf.ts`) and EPUB writer (`src/lib/epub.ts`, store-only ZIP + CRC-32, mimetype
  first) — no jsPDF/JSZip. Verified: PDF opens with `%PDF` header from an actual browser download;
  EPUB validated structurally in Node (zip CRCs pass, OPF/chapters correct — the test browser blocked
  the second automatic download, app flow completed). Smoke now 24 checks; a11y light+dark 20/20.
- **Hero 4 shipped: Autopilot publishing queue.** Server `schedules` table + publisher tick
  (scheduled → publishing → published, audited; the publish step itself is simulated pending real
  YouTube/Instagram APIs). Entitlement enforced server-side: Premium/Ultimate only (403
  `plan_required` otherwise — Pro now sees the locked variant). UI: composer with slot suggestions,
  grouped queue (Coming up / Published / Cancelled) auto-refreshing every 8s, stats, next-production
  stages, and a **Draft library** fed by History (Hero 1/2 outputs) that loads into the composer.
  Verified in-browser: Pro lock → upgrade → schedule in 10s → server published it. Smoke 46 checks.
- **Mantra (owner decision, Dec 2026):** "Research a niche, Create a Product or Offer, Run on
  Autopilot" — short form **Research · Create · Run on Autopilot** (brand tagline, browser title,
  login headline, dashboard sub). Sidebar groups are ordered to match: Research → Create → Run on
  Autopilot. Saved configs carrying the old tagline migrate automatically in `mergeConfig`.
- **Rebrand to NichePilot Lab (owner decision, Dec 2026):** domains `nichepilotlab.com` (primary)
  and `getnichepilotlab.pro` (redirect) purchased. Brand is now **NichePilot Lab — The AI Business
  Creation Engine**; product modules align to the image: **NicheFinder** (market/opportunity research —
  Trend Finder + Faceless Finder + sidebar group), **ProductBuilder** (Product Maker), **LaunchPilot**
  (Website Maker), **AutoPilot** (Autopilot page). Routes/URLs unchanged; saved brand configs migrate
  in `mergeConfig`. Deploy target renamed to Fly app `nichepilotlab` (see `DEPLOY.md`).
- **Public backend deployed (Fly, fra):** `nichepilotlab.fly.dev` serves SPA + API on one origin
  with a 1GB encrypted volume (scheduled snapshots). Incident contained during first boot: the
  `SEED_PASSWORD` secret hadn't landed, so the seeded owner briefly accepted the local default
  password — fixed by setting the secret, destroying the machine + volume, and reseeding fresh
  (verified: default password → 401, owner secret governs). Custom domains
  `nichepilotlab.com` + `www` are DNS-wired at Namecheap (A/AAAA → Fly) with Let's Encrypt
  certs issued and verified live; `getnichepilotlab.pro` redirect is the only loose end. Owner account starts Free on the
  fresh DB; admin self-switch to Ultimate is one Pricing click (admin endpoint).
- **Plan privilege is owner-granted only** (owner decision, final-deployment rule): server
  `/v1/me/plan` requires the `admin` role (seeded owner account); anyone else's plan is changed via
  `/v1/admin/users/:id/plan`, audited as `admin.plan_granted`. Client-side, self-upgrade is a no-op on
  the public demo (non-localhost, no session) and 403-reverts when signed in as a regular user;
  `/admin` plan/credit controls are disabled on the public host. Stripe webhooks become the second
  legitimate writer at monetization — never the browser button.
- **No shared demo persona (identity fix):** first visit now lands signed-out on `/login`
  (register-on-first-login creates the visitor's own free account) instead of auto-seeding a
  "Victor" session for everyone. Secure JSON parsing in `api.ts` (non-JSON 404s from static
  hosts fall back to local demo mode instead of erroring). Password note: local seed uses
  `demo1234` only when `SEED_PASSWORD` is unset (dev); deployed instances must set the secret —
  the public Fly backend's owner password is the owner's `SEED_PASSWORD` secret, never `demo1234`.
  Sign-in failures render inline on `/login` (role=alert) — toasts only exist inside the app
  shell, so login errors must not rely on them (reproduced live: wrong password failed silently).
  Email auth completed the same pass: bootstrap `demo1234` login forces a change (Settings →
  Password, `password_is_default` flag), authenticated change-password revokes other sessions,
  and forgot/reset works by 6-digit email code (Resend delivery when `RESEND_API_KEY` is set,
  dev-logged otherwise) — verified end-to-end locally including old-password rejection.
- **P0 hardening shipped:** security headers (CSP, nosniff, frame-deny, referrer) on API + static
  responses; per-IP auth rate limiting (429s); admin user management (list / grant / role / reset /
  delete behind the admin role, audited) with a console Users card; production throwaway-account
  cleanup + manual volume snapshot. Smoke now 46 checks. Email delivery completed the same day:
  Resend key set as a Fly secret (an initially-invalid key was replaced after the server logged
  Resend's exact 400; the retry queued successfully and the owner completed a live reset).
- **P1 shipped: live research ingestion (cache-first).** Server `research.mjs`: YouTube Data API
  search/videos/channels mapped to trend points + stats and channel rows, cached 6h in
  `research_cache` (single-flight, stale-while-revalidate, boot refresh for configured topics).
  Trend Finder/Faceless Finder use live data when a key is configured (badged "Live YouTube data ·
  updated …") and seeded sample otherwise; Admin console shows Research status + Refresh. Verified
  against a stub YouTube API locally (points/stats/channels mapped correctly; one live-fit crash
  found+fixed); production activates by setting the `YOUTUBE_API_KEY` Fly secret — no deploy needed.
  Smoke 46 checks.
- **Live testing:** the Phase-1 server also serves the built SPA (`dist/`) on one origin
  (`npm run build && npm run server`) for local full-stack testing. The permanent public URL is
  **GitHub Pages: https://trustgateconcept.github.io/makerlab-ai/** (repo `trustgateconcept/makerlab-ai`,
  Actions workflow `.github/workflows/pages.yml`, auto-deploys on push to `main`). Pages runs the SPA
  in local demo mode (no `/v1` backend; login falls back gracefully). Cloudflare quick tunnels were
  abandoned — both issued hostnames returned NXDOMAIN. A custom domain + named tunnel (or VPS deploy
  of the API) replaces Pages when the backend must go live too.
