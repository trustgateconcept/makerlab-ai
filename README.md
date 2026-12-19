# NichePilot Lab — independent clone of an observed SaaS feature set

A working rebuild of the product surface mapped in [`recon/FEATURES.md`](recon/FEATURES.md),
now with a real Phase-1 backend (see [`app/BACKEND.md`](app/BACKEND.md) and the full
[`PLAYBOOK.md`](PLAYBOOK.md) — also available as `PLAYBOOK.pdf` / `PLAYBOOK.docx`).
No proprietary code, assets or branding were copied — this is an independent implementation from
observed behaviour, with a different name and visual system.

## Run it

```bash
cd app
npm install
npm run server     # terminal 1 — API on http://127.0.0.1:8787 (optional but recommended)
npm run dev        # terminal 2 — SPA
```

Open http://localhost:5173 (or the port Vite prints). With the API server running, sign-in is a real
account: seeded demo user `trustgateconcept@gmail.com / demo1234`, or any new email registers on first sign-in.
Without the server, the app runs in local demo mode exactly as before. Verify the API with `npm run test:api`.

**Live demo:** https://trustgateconcept.github.io/makerlab-ai/ — GitHub Pages, auto-deployed from `main` on every push (`.github/workflows/pages.yml`). Runs in local demo mode (no backend); use the local stack above for real accounts/credits/jobs. **Custom domains purchased:** `nichepilotlab.com` (primary — wired to the Fly API deploy, see `DEPLOY.md`) and `getnichepilotlab.pro` (campaign redirect to the .com).

Production build: `npm run build` then `npm run preview`.

## What's included

| Area | Route | Behaviour |
|---|---|---|
| Dashboard | `/dashboard` | Topic-to-video hero, tool tiles, research tiles, recent creations, idea of the day |
| Video Maker | `/video-maker` | 9-step wizard: format → topic → angle → voice → script → visuals → captions → render → preview |
| Image Maker | `/image-maker` | Prompt/style/ratio/count → generated grid (Pro-gated on Free) |
| Digital Product Suite | `/product-suite` | Hub for makers, finders and analyzers |
| Product Maker | `/product-maker` | Ebook/planner/spreadsheet/journal/workbook outline + chapter editor (Pro) |
| Website Maker | `/website-maker` | 5-step Shopify theme builder with live preview |
| Faceless Finder | `/faceless-finder` | YouTube/Instagram tabs, niche + monetisation filters, channel detail modal |
| Trend Finder | `/trend-finder` | Recharts search-interest chart, verdict, outliers, fastest-growing niches |
| Store Finder | `/store-finder` | Filterable store table with modelled revenue estimates |
| Product Research | `/product-research` | Product + competitor analyzer with score, saturation and gaps |
| Ad Library | `/ad-library` | Meta/Instagram/TikTok ad cards with longevity scoring |
| Prompt Maker | `/prompt-maker` | Per-tool prompt builders, generation, copy-to-clipboard, recent list |
| AI Coach | `/coach` | Chat with credits, fast/deep toggle, starter prompts, canned domain answers |
| Autopilot | `/autopilot` | Premium gate for Free, queue/schedule/connections UI on paid plans |
| Settings | `/settings` | Profile, appearance, notifications, top-ups, characters, presets, usage, plan, team, AI connector |
| History | `/history` | Filterable archive across all creation types |
| Pricing | `/pricing` | Outcome-led tiers, capacity table, output previews, credit packs, FAQ, sticky CTA |
| Tutorial | `/tutorial` | Searchable guides |
| Style guide | `/styleguide` | Tokens with live contrast ratios, type scale, every component state |
| Owner console | `/admin` | Brand, plan prices, free limits, tool flags, announcement banner, plan switching, credit grants |

### Owner controls

`/admin` is a runtime control surface — changes apply immediately and survive a reload:

- **Brand** — product name, tagline, support email and accent colour. The accent is written into the
  `--color-brand*` tokens, so buttons, focus rings, badges, sidebar and charts all follow it. The
  console shows the live white-text contrast and warns below 4.5:1.
- **Plans and prices** — monthly/annual price per tier drives the upgrade page, the dialog and every
  saving calculation. (Display only for now; real entitlements must come from your billing server.)
- **Free limits** — videos, coach credits, trend searches and website builds. Lowering clamps accounts
  above the new ceiling.
- **Tool availability** — each tool is `Live`, `Preview` (visible with a notice) or `Off` (hidden from
  the sidebar, holding page at its URL). Nothing is deleted when a tool is switched off.
- **Announcement** — one banner across every page, with tone and an inline edit link.
- **Act as a customer / grant credits** — switch plans to test locks, and top up credits for support.

What stays out of the console on purpose: the type scale and contrast floor. Those are enforced by
`npm run check:a11y`, so legibility cannot regress through a settings change.

## Design and accessibility

The UI is built to a legibility baseline, not just a look:

- **12px floor.** No text renders smaller than 12px. Body is 15–16px, secondary 14px, meta 13px.
- **AA contrast.** Body text ≥ 4.5:1, large text ≥ 3:1, placeholders ≥ 4.5:1. Tokens live in `app/src/index.css`.
- **44px targets.** Buttons default to 44px tall, sidebar rows to 40px, inputs to 44px; nothing interactive is under 24px.
- **Visible focus.** A 2px brand ring with offset on every link, button, input, select and textarea. A skip link jumps to `#main`.
- **Motion is optional.** `prefers-reduced-motion` is honoured, and users can switch motion off entirely.
- **Reading comfort.** Settings → Appearance offers 100/110/120% text, higher contrast and reduced motion. Preferences persist locally and apply to every page.
- **Real previews over gradients.** The upgrade page shows a rendered video frame, a product page and a Shopify section, all built from DOM text so they stay sharp and readable at any size.

### Enforce it

```bash
cd app
npm run dev            # one terminal
npm run check:a11y     # another — Playwright + axe-core across all 19 routes
```

The gate fails on any text under 12px, AA contrast failures, controls under 24px, placeholder contrast
failures, or horizontal overflow. Useful variants:

```bash
A11Y_WIDTH=390 npm run check:a11y                 # mobile
A11Y_SCALE=xlarge A11Y_WIDTH=390 npm run check:a11y  # largest text on the smallest screen
A11Y_CONTRAST=high npm run check:a11y             # high-contrast theme
```

It uses your installed Edge (`channel: 'msedge'`) so no browser download is needed.


## Gating model

- **Free** — 12 videos (two per format), 20 trend searches, 40 coach credits, 6 website builds; product export is the paywall (Pro+), and Image Maker is locked behind an upgrade modal.
- **Pro / Premium / Ultimate** — switching plans in Pricing (or the upgrade modal) unlocks the gated tools and raises counters.

State (user, plan, usage, history) persists in `localStorage` under `makerlab-state-v1`.
Reset it in **Settings → Profile → Reset local data**, or from the devtools console:

```js
localStorage.removeItem('makerlab-state-v1')
```

## What is mocked

- Generation content (scripts, scenes, images, voice, store themes, coach answers) is still deterministic/simulated — server jobs meter and track it, but no real media is rendered yet.
- Auth is real against the local Phase-1 server (`app/server`, seeded demo user); billing, email, and YouTube/Drive connections are simulated. PDF/ePub product export is real.
- Research datasets are seeded samples in `app/src/lib/data.ts` (scored by `lib/affiliate.ts`); swap them for real sources with caching later.

## Structure

```
app/src
  App.tsx              routes + auth guard
  components/          Shell (sidebar), UI kit, Upgrade modal, ErrorBoundary
  lib/data.ts          seed datasets (formats, voices, channels, trends, stores, plans)
  lib/mock.ts          deterministic generators (script, outline, analysis, coach)
  lib/store.tsx        app state: user, plan, usage, history, prefs, toasts
  pages/               one file per route (StyleGuide.tsx documents the design system)
app/scripts/a11y.mjs   Playwright + axe-core legibility gate
```

## Productionise — phased plan (status as of Dec 2026)

The original list assumed a future backend; Phase 1 shipped a zero-dependency Node/SQLite server
instead (`app/server`, see `app/BACKEND.md` + `PLAYBOOK.md`). Current sequencing:

1. **Auth + tables — done, differently.** No Supabase: own scrypt auth, sessions, `users/projects/
   jobs/credit_ledger/schedules/audit_log`, server-enforced metering. Migrate SQLite → Postgres only
   when concurrency demands it (route shapes stay identical).
2. **CI legibility gate — landing with this change.** Every push/PR runs build + lint + API smoke +
   `check:a11y` (`.github/workflows/ci.yml`).
3. **Go public (next, on owner's word).** Deploy the API (`server/index.mjs` serves dist + `/v1` on one
   origin) to a small VPS/Fly/Railway with a custom domain, backups, and env secrets. GitHub Pages
   stays the demo-mode showcase; the deployed API makes shared-link visitors real accounts.
4. **Real research data.** Replace seeded datasets with a real source (start: YouTube Data API for
   Trend Finder) behind a server-side cache. After first beta feedback shows which numbers users distrust.
5. **Real generation pipeline.** Worker stages become actual script→TTS→image→render provider calls
   with per-job cost caps; polling upgrades to SSE progress. Before charging anyone.
6. **Stripe last.** Checkout + webhook-verified entitlements replace the demo plan endpoint.
   Charge only once generation is real.
