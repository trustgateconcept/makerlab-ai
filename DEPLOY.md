# Deploy — go public (API + SPA on one origin)

Status: deploy bundle committed (`Dockerfile`, `fly.toml`, this file). Remaining
steps are account creation + login, which only the owner can do. After that the
agent runs the deploy commands from this machine (cached Fly auth works the same
way the cached Git credential did).

**Domains owned:** `nichepilotlab.com` (primary product domain) and
`getnichepilotlab.pro` (campaign/redirect domain → 301 to the .com).

## Option A (recommended): Fly.io — ~€5/mo, persistent SQLite volume

You do (your own PowerShell, ~5 minutes):

```powershell
# 1. Install flyctl (official installer)
iwr https://fly.io/install.ps1 -useb | iex

# 2. Log in (browser opens — use the account that will own the app)
fly auth login

# 3. Create the app (name must be globally unique; if taken, pick a variant
#    and tell the agent the exact name so fly.toml can be updated)
fly apps create nichepilotlab

# 4. Persistent volume for the SQLite database at /data
fly volumes create nichepilotlab_data --size 1 -a nichepilotlab
```

Then reply **"fly ready"** (+ the app name if it differs). The agent then runs:

```powershell
fly deploy -a nichepilotlab      # builds ./Dockerfile, ships it, health-checks /v1/health
```

Verify: `https://nichepilotlab.fly.dev/v1/health` → `{ok:true,...}`, then open
`https://nichepilotlab.fly.dev/` and sign in with the seeded owner account
(`trustgateconcept@gmail.com` + the `SEED_PASSWORD` secret below — never the local
`demo1234` default on a public deployment).

Before the first deploy, set the owner seed password as a secret (choose a
strong value yourself; do not paste it in chat):

```powershell
fly secrets set SEED_PASSWORD=<your-strong-password> -a nichepilotlab
```

### Attach the custom domain (5 minutes, after the deploy verifies)

```powershell
fly certs add nichepilotlab.com -a nichepilotlab   # Fly provisions the TLS certificate
```

Then in Cloudflare DNS for `nichepilotlab.com`:
- Apex: CNAME `@` → `nichepilotlab.fly.dev` (Cloudflare apex flattening handles the root;
  set proxy **off / DNS-only** so Fly can validate and terminate TLS)
- `getnichepilotlab.pro`: 301 redirect to `https://nichepilotlab.com` (registrar redirect
  or a Cloudflare Redirect Rule)

Notes:
- Fly may ask for a payment method on new accounts (smallest machine + 1GB volume
  is a few USD/month). No card = use Option B.
- Backups: `fly volumes snapshots list -a nichepilotlab` / create manual snapshots;
  download the DB any time with `fly ssh sftp get /data/makerlab.db ./backup.db`.

## Option B: any Docker host / VPS (Hetzner ~€4–5/mo, maximum control)

```bash
docker build -t nichepilotlab .
docker volume create nichepilotlab_data
docker run -d --restart unless-stopped -p 8080:8080 \
  -e HOST=0.0.0.0 -e PORT=8080 -e MAKERLAB_DB=/data/makerlab.db \
  -v nichepilotlab_data:/data --name nichepilotlab nichepilotlab
```

Put Caddy/nginx with HTTPS in front for the domain; back up the volume nightly
(`restic` to object storage is the roadmap answer).

## What "live" means after this deploy

- One URL (`nichepilotlab.com`) serves the built SPA **and** `/v1` (same-origin)
- Real accounts (register/login), server-enforced credits/ledger, jobs, Autopilot queue
- GitHub Pages stays as the demo-mode showcase; the Fly/domain URL is the real product
- Every `git push` to `main` still auto-deploys Pages; API redeploys via `fly deploy`
  (add a GitHub Action with `FLY_API_TOKEN` secret later for push-to-deploy parity)
