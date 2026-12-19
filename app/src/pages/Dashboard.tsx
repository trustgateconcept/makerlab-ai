import { useNavigate } from 'react-router-dom'
import {
  Video, Image, ShoppingBag, Globe2, MessagesSquare, Wand2, Search, TrendingUp,
  Store, FlaskConical, Megaphone, ArrowRight, Sparkles, Zap, Clock,
} from 'lucide-react'
import { useApp } from '../lib/store'
import { Badge, Button, Card, GradientArt, PageHeader, Stat } from '../components/ui'

const tiles = [
  { to: '/image-maker', icon: Image, title: 'Image Maker', sub: 'Thumbnails, channel art and characters', tone: 'from-sky-500/15 to-blue-500/5' },
  { to: '/product-suite', icon: ShoppingBag, title: 'ProductBuilder', sub: 'Ebooks, planners and spreadsheets', tone: 'from-emerald-500/15 to-teal-500/5' },
  { to: '/website-maker', icon: Globe2, title: 'LaunchPilot', sub: 'A landing page to sell what you make', tone: 'from-amber-500/15 to-orange-500/5' },
  { to: '/history', icon: MessagesSquare, title: 'Chat History', sub: 'Pick up a recent conversation', tone: 'from-violet-500/15 to-purple-500/5' },
  { to: '/prompt-maker', icon: Wand2, title: 'Prompt tools', sub: 'For ChatGPT, Claude, Gemini and more', tone: 'from-fuchsia-500/15 to-pink-500/5' },
]

const research = [
  { to: '/faceless-finder', icon: Search, title: 'Faceless Finder', sub: 'Channels already working in your niche' },
  { to: '/trend-finder', icon: TrendingUp, title: 'Trend Finder', sub: 'What people are searching for now' },
  { to: '/store-finder', icon: Store, title: 'Store Finder', sub: 'Shops selling digital products' },
  { to: '/product-research', icon: FlaskConical, title: 'Product Research', sub: 'Find something worth making' },
  { to: '/ad-library', icon: Megaphone, title: 'Ad Library', sub: 'Ads that are working right now' },
]

export default function Dashboard() {
  const nav = useNavigate()
  const { user, usage, history } = useApp()

  return (
    <div>
      <PageHeader
        eyebrow="Dashboard"
        title={`Welcome back, ${(user?.name ?? 'there').split(' ')[0]}`}
        sub="Research a niche, create a product or offer, then run it on Autopilot."
        right={<div className="flex flex-wrap gap-2"><Badge tone="brand"><Zap className="size-3" />{user?.plan} plan</Badge><Badge>{usage.videosLeft} videos left</Badge><Badge>{usage.coachCredits} coach credits</Badge></div>}
      />

      <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-[#1c1533] via-[#2b1e5e] to-[#5b39d6] p-6 text-white md:p-8">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 85% 15%, #fff 0, transparent 30%)' }} />
        <div className="relative grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-surface/10 px-2.5 py-1 text-xs font-medium"><Video className="size-3.5" />Faceless video maker</div>
            <h2 className="text-2xl font-bold leading-tight md:text-3xl">Type a topic. Get the script, voiceover and every scene.</h2>
            <p className="mt-2 max-w-md text-sm text-white/70">Your first video is free — no card needed. Pick a format and the 9-step wizard handles the rest.</p>
            <form className="mt-5 flex max-w-lg flex-col gap-2 sm:flex-row" onSubmit={e => { e.preventDefault(); const t = new FormData(e.currentTarget).get('topic'); nav(`/video-maker?topic=${encodeURIComponent(String(t ?? ''))}`) }}>
              <input name="topic" placeholder="e.g. why the ocean is still unexplored" className="flex-1 rounded-xl bg-surface/95 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-subtle" />
              <Button type="submit" variant="dark" className="border border-white/20 bg-surface text-ink hover:bg-surface/90">Start a video</Button>
            </form>
            <div className="mt-2 flex gap-2">
              <button onClick={() => nav('/video-maker?format=short')} className="rounded-lg border border-white/20 px-2.5 py-1 text-xs text-white/80 hover:bg-surface/10">Short form</button>
              <button onClick={() => nav('/video-maker?format=long')} className="rounded-lg border border-white/20 px-2.5 py-1 text-xs text-white/80 hover:bg-surface/10">Long form</button>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="floaty rounded-2xl border border-white/15 bg-surface/10 p-3 backdrop-blur">
              <GradientArt seed="dashboard-hero" ratio="aspect-video" label="SCENE 04 · Deep ocean trench" />
              <div className="mt-2 flex items-center justify-between text-xs text-white/70"><span>Narration + captions ready</span><span>0:42 / 7:12</span></div>
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Plan" value={<span className="capitalize">{user?.plan}</span>} hint={user?.plan === 'free' ? 'Upgrade for the full suite' : 'All makers unlocked'} />
        <Stat label="Videos left" value={usage.videosLeft} hint="Free formats" />
        <Stat label="Coach credits" value={usage.coachCredits} hint="This month" />
        <Stat label="Trend searches" value={usage.trendSearches} hint="This month" />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Also make</h2>
        <button onClick={() => nav('/product-suite')} className="text-xs font-medium text-brand hover:underline">Browse all tools</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map(t => (
          <Card key={t.title} className="group flex items-center gap-3 p-4" onClick={() => nav(t.to)}>
            <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${t.tone} text-brand`}><t.icon className="size-5" /></div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t.title}</div>
              <div className="truncate text-xs text-muted">{t.sub}</div>
            </div>
            <ArrowRight className="size-4 text-subtle transition group-hover:translate-x-0.5 group-hover:text-brand" />
          </Card>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Find your next idea</h2>
        <button onClick={() => nav('/trend-finder')} className="text-xs font-medium text-brand hover:underline">See what's growing</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {research.map(r => (
          <Card key={r.title} className="group p-4" onClick={() => nav(r.to)}>
            <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-panel text-brand"><r.icon className="size-4" /></div>
            <div className="text-[0.8125rem] font-semibold">{r.title}</div>
            <div className="mt-0.5 text-xs leading-snug text-muted">{r.sub}</div>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold">Recent creations</h2>
            <button onClick={() => nav('/history')} className="text-xs font-medium text-brand hover:underline">View history</button>
          </div>
          <div className="divide-y divide-line">
            {history.slice(0, 4).map(h => (
              <div key={h.id} className="flex items-center gap-3 py-2.5">
                <div className="flex size-9 items-center justify-center rounded-lg bg-panel text-brand"><Clock className="size-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.8125rem] font-medium">{h.title}</div>
                  <div className="text-xs text-muted capitalize">{h.type} · {h.meta}</div>
                </div>
                <Badge tone={h.status === 'ready' ? 'green' : 'amber'}>{h.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-[#fff7ed] to-white p-5">
          <div className="flex items-center gap-2 text-[0.8125rem] font-bold"><Sparkles className="size-4 text-amber-500" />Idea of the day</div>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">"Gut health" is up <b className="text-ink">49%</b> this quarter and has fewer than 40 faceless channels above 100k subs. A 7-part explainer series with a printable meal planner is a clean bundle play.</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="soft" onClick={() => nav('/trend-finder?q=gut health')}>Open in Trend Finder</Button>
            <Button size="sm" variant="ghost" onClick={() => nav('/product-suite')}>Make the planner</Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
