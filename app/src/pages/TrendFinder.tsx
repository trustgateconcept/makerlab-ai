import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Search, TrendingUp, Flame, Globe2, Calendar, ArrowUpRight, Lock } from 'lucide-react'
import { Badge, Button, Card, Input, PageHeader, Tabs } from '../components/ui'
import { growingNiches } from '../lib/data'
import { series } from '../lib/mock'
import { useApp } from '../lib/store'
import { UpgradeModal } from '../components/Upgrade'

type Mode = 'trends' | 'outliers' | 'explore'

export default function TrendFinder() {
  const { usage, spend, user, toast } = useApp()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>('trends')
  const [q, setQ] = useState(params.get('q') ?? '')
  const [active, setActive] = useState(params.get('q') ?? 'faceless youtube')
  const [range, setRange] = useState('Past 12 months')
  const [region, setRegion] = useState('Worldwide')
  const [upgrade, setUpgrade] = useState(false)

  const data = useMemo(() => series(active + range, 52), [active, range])
  const outliers = useMemo(() => growingNiches.slice(0, 10).map(n => ({ ...n, spike: series('outlier' + n.topic, 26) })), [])

  const run = (term?: string) => {
    const t = (term ?? q).trim()
    if (!t) { toast('Type a topic to explore.', 'warn'); return }
    if (user?.plan === 'free' && usage.trendSearches <= 0) { setUpgrade(true); return }
    if (!spend('trendSearches')) { setUpgrade(true); return }
    setActive(t)
    toast(`Showing YouTube interest for “${t}”.`, 'success')
  }

  const growth = useMemo(() => {
    const first = data[0].value
    const last = data[data.length - 1].value
    return Math.round(((last - first) / first) * 100)
  }, [data])

  return (
    <div>
      <PageHeader
        eyebrow="Research"
        title="Trend Finder"
        sub="Is this YouTube niche growing? Type any topic and see how search interest has moved before you build a channel around it."
        right={<Badge tone="brand"><Flame className="size-3" />{user?.plan === 'free' ? `${usage.trendSearches} searches left` : 'Unlimited'}</Badge>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Tabs value={mode} onChange={setMode} tabs={[
          { id: 'trends', label: 'Trends', icon: <TrendingUp className="size-3.5" /> },
          { id: 'outliers', label: 'Outliers', icon: <Flame className="size-3.5" /> },
          { id: 'explore', label: 'Explore', icon: <Globe2 className="size-3.5" /> },
        ]} />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs">
            <Globe2 className="size-3.5 text-muted" />
            <select value={region} onChange={e => setRegion(e.target.value)} className="bg-transparent outline-none">
              <option>Worldwide</option><option>United States</option><option>United Kingdom</option><option>India</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs">
            <Calendar className="size-3.5 text-muted" />
            <select value={range} onChange={e => setRange(e.target.value)} className="bg-transparent outline-none">
              <option>Past 12 months</option><option>Past 30 days</option><option>Past 5 years</option>
            </select>
          </label>
        </div>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[240px] flex-1">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Keyword</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && run()} placeholder="Enter keyword or search term" className="pl-9" />
            </div>
          </div>
          <Button onClick={() => run()} icon={<Search className="size-4" />}>Explore</Button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-[1fr_220px]">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold">{active}</h2>
              <Badge tone={growth >= 0 ? 'green' : 'red'}><ArrowUpRight className="size-2.5" />{growth >= 0 ? '+' : ''}{growth}% {range.toLowerCase()}</Badge>
              <Badge>{region}</Badge>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6d4af5" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#6d4af5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--color-subtle)' }} tickLine={false} axisLine={false} interval={7} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--color-subtle)' }} tickLine={false} axisLine={false} width={34} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--color-line)', background: 'var(--color-surface)', color: 'var(--color-ink)', fontSize: 12 }} />
                  <Area type="monotone" dataKey="value" stroke="var(--color-brand)" strokeWidth={2.5} fill="url(#trend)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2">
            <div className="rounded-xl border border-line p-3">
              <div className="text-xs uppercase tracking-wide text-muted">Search interest</div>
              <div className="text-xl font-bold">{data[data.length - 1].value}</div>
              <div className="text-xs text-muted">index · peak {Math.max(...data.map(d => d.value))}</div>
            </div>
            <div className="rounded-xl border border-line p-3">
              <div className="text-xs uppercase tracking-wide text-muted">Verdict</div>
              <div className="mt-0.5 text-[0.8125rem] font-semibold">{growth > 25 ? 'Rising fast — move now' : growth > 0 ? 'Steady growth — worth testing' : 'Flat or fading — niche down'}</div>
            </div>
            <Button variant="outline" size="sm" className="w-full" onClick={() => run(active + ' for beginners')}>Check a related angle</Button>
          </div>
        </div>
      </Card>

      {mode === 'outliers' && (
        <Card className="mt-4 p-5">
          <div className="mb-3 flex items-center gap-2"><Flame className="size-4 text-amber-500" /><h2 className="text-sm font-bold">Outlier videos this week</h2><Badge tone="amber">NEW</Badge></div>
          <div className="divide-y divide-line">
            {outliers.map(o => (
              <div key={o.topic} className="flex items-center gap-3 py-2.5">
                <span className="w-14 text-xs font-bold text-muted">x{(2 + o.rank / 5).toFixed(1)}</span>
                <span className="text-lg">{o.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.8125rem] font-medium capitalize">{o.topic}</div>
                  <div className="text-xs text-muted">Performs {2 + o.rank}× the channel's median views</div>
                </div>
                <Badge tone="green">+{o.growth}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-sm font-bold">Fastest growing niches</h2>
            <span className="text-xs text-muted">Updated 7 Dec 2026</span>
          </div>
          <p className="mb-3 text-xs text-muted">Measured on real YouTube search data, year over year.</p>
          <div className="scrollbar-thin max-h-[420px] overflow-y-auto">
            {growingNiches.map(n => (
              <button key={n.topic} onClick={() => { setQ(n.topic); run(n.topic) }}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-panel">
                <span className="w-5 text-xs font-bold text-muted">{n.rank}</span>
                <span>{n.emoji}</span>
                <span className="flex-1 text-[0.8125rem] font-medium capitalize">{n.topic}</span>
                {n.isNew && <Badge tone="amber">NEW</Badge>}
                <span className="text-xs font-bold text-emerald-700">+{n.growth}%</span>
              </button>
            ))}
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-brand-soft to-white p-5">
          <div className="flex items-center gap-2 text-[0.8125rem] font-bold"><TrendingUp className="size-4 text-brand" />How to read this</div>
          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-muted">
            <li><b className="text-ink">Search interest</b> is a relative index, not raw views. Compare topics, not absolute numbers.</li>
            <li><b className="text-ink">Outliers</b> flag videos that beat their channel's median by 2× or more — the fastest way to see what the algorithm is rewarding.</li>
            <li><b className="text-ink">Growing niches</b> combine search growth with channel supply, so a high-growth topic with few faceless channels ranks first.</li>
          </ul>
          {user?.plan === 'free' && (
            <div className="mt-4 rounded-xl border border-line bg-surface p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold"><Lock className="size-3.5 text-brand" />Free plan · 10 searches a month</div>
              <Button size="sm" className="mt-2 w-full" onClick={() => setUpgrade(true)}>Get unlimited research</Button>
            </div>
          )}
        </Card>
      </div>

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}
