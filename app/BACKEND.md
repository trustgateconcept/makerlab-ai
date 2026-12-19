# Backend — Phase 1 (running)

The mock-only prototype is now backed by a real, owner-controlled API server.
This is deliberately **Phase 1**: the smallest server that makes accounts,
credits, projects and jobs real, with zero new infrastructure to operate.

## Run it

```bash
cd app
npm run server     # terminal 1 — API on http://127.0.0.1:8787
npm run dev        # terminal 2 — SPA (Vite proxies /v1 and /health to the API)
```

Seeded demo account (created on first boot, disable with `SEED_DEMO=0`):

| Email | Password |
|---|---|
| `trustgateconcept@gmail.com` | `demo1234` |

Any other email + password (8+ chars) registers on first sign-in from the
login page. If the API server is **not** running, the SPA falls back to the
previous local demo mode (`localStorage`) — the UI never breaks, it just
stops being authoritative.

Verify the API on its own:

```bash
npm run test:api   # 46 checks: auth lifecycle (change/reset), ledger, jobs, refund, spend/product metering, autopilot, admin-only plan grants + user management, research fallback, rate limiting
```

## How it works

- **Stack:** Node ≥ 22 built-ins only (`node:http`, `node:sqlite`, `node:crypto`).
  No `npm install` needed for the server. SQLite file at `server/data/makerlab.db`
  (git-ignored). Switch to Postgres later by replacing the data layer — the
  route shapes stay the same.
- **Auth:** scrypt-hashed passwords, opaque bearer session tokens (stored
  SHA-256-hashed), 30-day expiry, logout revokes.
- **Credits:** every balance change is an append-only row in `credit_ledger`
  written in the same transaction as the balance update. Job creation checks
  and charges atomically; a failed job refunds automatically.
- **Jobs:** `queued → scripting → voicing → imaging → assembling → encoding → done`
  with `progress`, `error`, and the original input preserved. The tick worker
  is in-process for now; the stage names are the contract a real
  ffmpeg/TTS/LLM worker will implement. A topic containing `__FAIL__` makes a
  job fail at encode (used by the smoke test to prove the refund path).
- **Plans (owner-granted only):** `POST /v1/me/plan` requires the `admin` role
  (403 `admin_required` otherwise); granting any user their plan goes through
  `POST /v1/admin/users/:id/plan`, audited as `admin.plan_granted`. The seeded
  demo account is the owner. Before charging anyone, replace both with
  Stripe-webhook-written entitlements — the browser never grants privilege.
- **Audit:** logins, registrations, plan changes and job lifecycle events are
  recorded in `audit_log`.

## API surface

| Route | Purpose |
|---|---|
| `GET /health` | Liveness + job counts |
| `POST /v1/auth/register` · `/login` · `/logout` | Accounts and sessions |
| `POST /v1/me/password` | Authenticated password change (other sessions revoked) |
| `POST /v1/auth/forgot` · `/reset` | Email-code reset: generic 200; code hashed + 15-min expiry; Resend delivery when `RESEND_API_KEY` set, else dev-logged |
| `GET /v1/me` | Current user + usage balances |
| `GET /v1/me/usage` | Balances + last 50 ledger entries |
| `POST /v1/me/spend` | Metered spend `{kind:'trend'|'coach'|'image'|'website', amount}` → user; **402** when exhausted (trend is free-plan-only metering; paid = unlimited research) |
| `GET/POST /v1/autopilot/schedules` · `POST .../:id/cancel` | Publishing queue (**403** unless Premium/Ultimate); publisher tick moves due items scheduled → publishing → published |
| `POST /v1/me/plan` | Owner (admin role) self-switch only — 403 `admin_required` otherwise |
| `POST /v1/admin/users/:id/plan` | Owner grants any user's plan + paid floors (audited) |
| `GET /v1/admin/users` · `POST .../:id/role` · `POST .../:id/password` · `DELETE .../:id` | Owner-only user management (audited; self-delete/demote and last-admin deletion blocked) |
| `GET /v1/research/trends?topic=` · `GET /v1/research/channels?q=` | Live YouTube cache (6h TTL, stale-while-revalidate) or `{source:'sample'}` fallback |
| `GET /v1/admin/research/status` · `POST /v1/admin/research/refresh` | Owner-only: ingestion status + forced refresh (topics from `RESEARCH_TOPICS`) |
| `POST/GET /v1/projects` | Per-user projects |
| `POST /v1/jobs` · `GET /v1/jobs` · `GET /v1/jobs/:id` | `video_render` + `product_export` jobs, metered per type (`402` when out of that credit; Free has 0 product credits) |

Env: `PORT` (8787), `HOST` (127.0.0.1), `MAKERLAB_DB`, `SEED_DEMO=0`,
`JOB_TICK_MS` (700), and `VITE_API_URL` for production builds (dev uses the
Vite proxy). See `.env.example`.

## Deferred until necessary (by owner decision)

Full ownership/admin program (roles, break-glass, approvals), Postgres +
Redis/BullMQ, object storage, provider adapters, Stripe billing, email,
backups/PITR, deploy pipeline. Each lands when the Phase-1 server proves
people want the product — not before.
