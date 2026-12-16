# Digital Maker AI — Feature Recon (from live app, authenticated Free plan)

Source: https://digitalmaker.ai — session as "Victor", Free plan.
Purpose: independent reimplementation. Do not copy proprietary code/assets/branding.

## Stack observed

- Frontend: Vite + React SPA, single entry `assets/index-DnMa3jrZ.js` (+ 188 lazy chunks)
- CSS: one global stylesheet `assets/index-kbzT2VhK.css`
- Auth/DB: Supabase (`ugievovkhbbzemzslxzq.supabase.co`), session token in `localStorage` (`sb-…-auth-token`)
- Analytics: PostHog, Meta Pixel, Google Ads, TikTok pixel, Sentry
- UI patterns: sidebar shell (collapsible), dashboard tiles, multi-step wizards, data tables with filters, upgrade modals/gates, credits/usage counters
- Payments: Stripe portal + PayPal subscribe/upgrade; one-time "packs" (HD, Image, 3D, Avatar, Coach, Autopilot)

## Route map

| Route | Feature |
|---|---|
| `/dashboard` | Home: start video, tiles for makers/finders |
| `/free-video` | Long-form faceless video wizard (9 steps) |
| `/video-maker` (marketing → `/pricing`) | Video product landing |
| `/image-maker` | Image Maker (Pro-gated) |
| `/faceless-finder` | Faceless channel discovery |
| `/faceless-youtube-channel-finder`, `/faceless-welcome`, `/faceless` | Finder funnel pages |
| `/trend-finder` | YouTube trend/outlier research |
| `/store-finder` | Digital-product store database (338 stores) |
| `/product-research`, `/product-research-tools` | Product Analyzer + Competitor Analyzer |
| `/product-search-history` | Past analyses |
| `/autopilot` | Autopilot (Premium/Ultimate) |
| `/tools/prompt-builder` | Prompt Maker for 10+ AI tools |
| `/prompts`, `/prompts/claude`, `/prompts/google-antigravity` | Prompt library pages |
| `/digital-product-suite` | Hub: Product Maker, Website Maker, Store Finder, analyzers, Ad Library |
| `/tools/website-builder` | Shopify store theme generator (5 steps) |
| `/history-archives` | History hub |
| `/history/{videos,images,ebooks,spreadsheets,planners,journals,workbooks,websites,competitor-analyzer}` | Per-type history |
| `/chat/:id` | AI Coach chat |
| `/settings` | Profile, Notifications, Top-ups, Characters, Presets, Usage, Plan, Team, AI Connector (API/Drive) |
| `/pricing`, `/billing`, `/billing/recover` | Plans and billing |
| `/tutorial`, `/autopilot-terms` | Docs |
| Public: `/about`, `/faq`, `/contact`, `/blog/*`, `/commercial-use`, admin routes | Marketing/admin |

## Feature inventory

### 1. Video Maker (`/free-video`, 9 steps)
Step 1 — video format:
- Long Form 16:9 up to 8 min
- Short Form 9:16 up to 60 s
- Animated AI Podcast (2 hosts)
- Single Scene
- Drag & Drop Video (up to 40 own pictures)
- Drag & Drop Movie (own clips, up to 8 min)
- Paid: AI Avatar (Premium/Ultimate), Whiteboard Animation, 3D Animated films

Downstream steps (inferred from UI + chunk names): topic/prompt → script options → voice → scenes/images → captions/style → render → preview/download. Free tier: 6 free videos (one per format), watermark.

### 2. Image Maker (Pro)
Thumbnails, channel art, characters, logos/mockups. Character consistency + saved characters (Settings → Characters). Image packs/credits.

### 3. Faceless Finder
- Search channels/keywords/affiliates
- Tabs: YouTube / Instagram
- Filters: niche, subscriber sort, "sells digital products", "affiliates", "has Instagram"
- Result cards → channel detail (subs, revenue estimate, monetisation)

### 4. Trend Finder
- YouTube search-interest charts per keyword
- Tabs: Trends / Outliers (NEW) / Explore; geo + 12-month window
- "Fastest growing niches" weekly table (growth % vs prior year)
- 10 searches/month on Free

### 5. Store Finder
- 338 digital-product stores
- Filters: marketing channel, product type, blog status, min/max revenue, keyword
- Sort: revenue / subscribers; table with product focus, channels, products, est. revenue (gated)

### 6. Product / Competitor Analyzer
- Paste product URL → replication viability, saturation, improvement gaps
- Competitor store/creator breakdown: range, pricing, positioning, gaps
- History table

### 7. Ad Library
- Search live Meta/Instagram ads, high-performing creatives

### 8. Prompt Maker
Per-tool prompt builders: Claude, Gemini, Gemini Notebook, ChatGPT, Make.com, Google Flow, Google AI Studio, Google Antigravity, Google Stitch, ElevenLabs (+ library/history).

### 9. Digital Product Suite
Product Maker (ebooks, planners, spreadsheets, journals, workbooks) with editors and export; Website Maker (5-step Shopify theme: products → audience → colour → Shopify account → generate; 3 free lifetime generations); history per type.

### 10. AI Coach
- Chat with attachments, model toggle "Fast", quick-start intents (Faceless YouTube / Digital products)
- Credit counter (20/month Free), persisted chat history

### 11. Autopilot (Premium/Ultimate)
- Topic list + schedule → auto script/scene/voice/title/caption/thumbnail → posts to YouTube
- YouTube connect, Google Drive connect, social posting edge functions

### 12. Account / Growth
- Settings: profile, notifications, top-ups, characters, presets, usage, plan, team members, AI connector (API keys, Drive)
- MCP API keys, team members, onboarding survey
- Referral/announcement bars, upgrade modals everywhere

## Backend surface observed

Supabase tables used by client:
`users`, `subscriptions`, `usage_tracking`, `user_usage`, `faceless_video_usage`, `chat_history`, `saved_characters`, `autopilots`, `autopilot_items`, `google_drive_connections`, `mcp_api_keys`, `onboarding_survey`

Edge functions referenced: `trend-finder`, `character-look`, `request-account-deletion`, `presenters`, `video-editor`, `social-posting`, `youtube-connect`, `drive-oauth-start`, `drive-folder`, `drive-disconnect`, `meta-connect`, `team-members`, `validate-elevenlabs-key`, `create-portal-session`, `paypal-subscribe`, `paypal-upgrade`, `*-pack-checkout` (hd/image/3d/avatar/coach/autopilot), `anim3d-cast`, `autopilot-runner`, `broadcast`, `surveys`.

RPC: `get_auto_topup`.

## Pricing observed

- Free $0 — 6 free videos (one per format), 3,400+ channels, 10 trend searches, 20 coach credits, 3 website builds
- Pro — $44/mo or $20.75/mo annual ($249/yr): 40 video min, 1080p HD packs, 50 AI images, Image Maker, digital product suite
- Premium — from $39.92/mo annual: + avatars, whiteboard, Autopilot
- Ultimate — top tier
- Packs: HD, Image, 3D ($32+), Avatar, Coach, Autopilot

## Unknowns / not yet probed

- Exact step-by-step fields in video wizard steps 2–9
- Generation APIs behind edge functions (model/provider, queue, rendering pipeline)
- Image/product maker editors and export formats
- Limits enforced server-side vs client-side
- Admin functionality

## Clone plan (proposed)

Phase 1 — Foundation
- Vite + React + TS + Tailwind, sidebar shell, routing, design tokens
- Mock auth (local) or Supabase; dashboard with tiles
- Shared UI: wizard, data table, upgrade modal, credits

Phase 2 — Research tools
- Trend Finder (charts + growth table), Faceless Finder, Store Finder, Prompt Maker
- Seed data + filter/sort/search

Phase 3 — Creation tools
- Video wizard (9 steps) with mock generation/progress/render
- Image Maker grid, Product Maker editors, Website Maker 5-step
- History/archives per type

Phase 4 — Account & automation
- AI Coach chat, Autopilot scheduling, settings tabs, billing UI
