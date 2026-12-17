# Deploy — go public (API + SPA on one origin)

Status: deploy bundle committed (`Dockerfile`, `fly.toml`, this file). Remaining
steps are account creation + login, which only the owner can do. After that the
agent runs the deploy commands from this machine (cached Fly auth works the same
way the cached Git credential did).

## Option A (recommended): Fly.io — ~€5/mo, persistent SQLite volume

You do (your own PowerShell, ~5 minutes):

```powershell
# 1. Install flyctl (official installer)
iwr https://fly.io/install.ps1 -useb | iex

# 2. Log in (browser opens — use the account that will own the app)
fly auth login

# 3. Create the app (name must be globally unique; if taken, pick e.g. makerlab-ai-api
#    and tell the agent the exact name so fly.toml can be updated)
fly apps create makerlab-ai

# 4. Persistent volume for the SQLite database at /data
fly volumes create makerlab_data --size 1 -a makerlab-ai
```

Then reply **"fly ready"** (+ the app name if it differs). The agent then runs:

```powershell
fly deploy -a makerlab-ai        # builds ./Dockerfile, ships it, health-checks /v1/health
```

Verify: `https://makerlab-ai.fly.dev/v1/health` → `{ok:true,...}`, then open
`https://makerlab-ai.fly.dev/` and sign in with the seeded demo user
(`victor@example.com / demo1234` — disable seeding for real users with
`fly secrets set SEED_DEMO=0`).

Notes:
- Fly may ask for a payment method on new accounts (smallest machine + 1GB volume
  is a few USD/month). No card = use Option B.
- Backups: `fly volumes snapshots list -a makerlab-ai` / create manual snapshots;
  download the DB any time with `fly ssh sftp get /data/makerlab.db ./backup.db`.

## Option B: any Docker host / VPS (Hetzner ~€4–5/mo, maximum control)

```bash
docker build -t makerlab .
docker volume create makerlab_data
docker run -d --restart unless-stopped -p 8080:8080 \
  -e HOST=0.0.0.0 -e PORT=8080 -e MAKERLAB_DB=/data/makerlab.db \
  -v makerlab_data:/data --name makerlab makerlab
```

Put Caddy/nginx with HTTPS in front for a domain; back up the volume nightly
(`restic` to object storage is the roadmap answer).

## What "live" means after this deploy

- One URL serves the built SPA **and** `/v1` (same-origin, no CORS, no proxy)
- Real accounts (register/login), server-enforced credits/ledger, jobs, Autopilot queue
- GitHub Pages stays as the demo-mode showcase; the Fly URL is the real product
- Every `git push` to `main` still auto-deploys Pages; API redeploys via `fly deploy`
  (add a GitHub Action with `FLY_API_TOKEN` secret later for push-to-deploy parity)
