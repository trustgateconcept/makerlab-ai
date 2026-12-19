import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Play, Camera, SlidersHorizontal, TrendingUp, DollarSign, Users, ExternalLink, BadgeCheck, Target, Check } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Tabs, cn } from '../components/ui'
import { channels, type Channel } from '../lib/data'
import { channelFit } from '../lib/affiliate'
import { apiGetChannelResearch, hasApiToken, type ChannelResearch } from '../lib/api'
import { hashColor } from '../lib/mock'

type Platform = 'youtube' | 'instagram'

const nf = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const money = (n: number) => `$${nf.format(n)}/mo`

export default function FacelessFinder() {
  const nav = useNavigate()
  const [platform, setPlatform] = useState<Platform>('youtube')
  const [q, setQ] = useState('')
  const [niche, setNiche] = useState('All niches')
  const [sort, setSort] = useState('Subscribers: high to low')
  const [products, setProducts] = useState(false)
  const [affiliates, setAffiliates] = useState(false)
  const [affReady, setAffReady] = useState(false)
  const [insta, setInsta] = useState(false)
  const [active, setActive] = useState<Channel | null>(null)
  const [live, setLive] = useState<ChannelResearch | null>(null)

  const niches = useMemo(() => ['All niches', ...Array.from(new Set(channels.map(c => c.niche)))], [])
  useEffect(() => {
    let cancelled = false
    if (platform !== 'youtube' || !hasApiToken()) { setLive(null); return }
    const q = niche !== 'All niches' ? `${niche} faceless channel` : 'faceless youtube channels'
    apiGetChannelResearch(q).then(d => {
      if (!cancelled) setLive(d.source === 'youtube' && d.channels?.length ? d : null)
    }).catch(() => { if (!cancelled) setLive(null) })
    return () => { cancelled = true }
  }, [platform, niche])

  const liveChannels = useMemo<Channel[]>(() => {
    if (platform !== 'youtube' || !live?.channels?.length) return []
    return live.channels.map((c, i) => ({
      id: `live-${i}-${c.name}`,
      name: c.name,
      handle: c.handle || `@${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
      niche: niche !== 'All niches' ? niche : 'Faceless',
      platform: 'youtube' as const,
      subs: c.subs,
      revenue: Math.round(c.subs * 0.011),
      sellsProducts: false,
      affiliates: false,
      hasInstagram: false,
      growth: Math.max(3, Math.min(60, c.videos ? Math.round((c.views / c.videos) / 300) : 10)),
      gradient: hashColor(c.name),
    }))
  }, [live, niche, platform])

  const fits = useMemo(() => new Map([...channels, ...liveChannels].map(c => [c.id, channelFit(c)])), [liveChannels])

  const results = useMemo(() => {
    let rows = (platform === 'youtube' && liveChannels.length ? liveChannels : channels).filter(c => c.platform === platform)
    if (q.trim()) {
      const s = q.toLowerCase()
      rows = rows.filter(c => c.name.toLowerCase().includes(s) || c.handle.includes(s) || c.niche.toLowerCase().includes(s))
    }
    if (niche !== 'All niches') rows = rows.filter(c => c.niche === niche)
    if (products) rows = rows.filter(c => c.sellsProducts)
    if (affiliates) rows = rows.filter(c => c.affiliates)
    if (affReady) rows = rows.filter(c => (fits.get(c.id)?.score ?? 0) >= 60)
    if (insta) rows = rows.filter(c => c.hasInstagram)
    return rows.sort((a, b) => sort.startsWith('Subscribers') ? b.subs - a.subs : sort.startsWith('Revenue') ? b.revenue - a.revenue : sort.startsWith('Affiliate') ? (fits.get(b.id)?.score ?? 0) - (fits.get(a.id)?.score ?? 0) : b.growth - a.growth)
  }, [platform, q, niche, sort, products, affiliates, affReady, insta, fits, liveChannels])

  return (
    <div>
      <PageHeader
        eyebrow="NicheFinder"
        title="Faceless Finder"
        sub="Discover faceless, AI-generated channels worth copying. Every channel is scored for affiliate fit — who sells, who promotes, and what is copyable."
        right={<Badge tone="brand"><Users className="size-3" />{platform === 'youtube' && liveChannels.length ? `${liveChannels.length} live channels` : `${channels.length} channels in sample data`}</Badge>}
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[260px] flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search channels, keywords or affiliates (e.g. ElevenLabs)" className="pl-9" />
          </div>
          <Tabs value={platform} onChange={setPlatform} tabs={[
            { id: 'youtube', label: 'YouTube', icon: <Play className="size-3.5" /> },
            { id: 'instagram', label: 'Instagram', icon: <Camera className="size-3.5" /> },
          ]} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[250px_1fr]">
        <Card className="h-fit p-4">
          <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted"><SlidersHorizontal className="size-3.5" />Filters</div>
          <div className="space-y-4">
            <Field label="Niche"><Select value={niche} onChange={e => setNiche(e.target.value)}>{niches.map(n => <option key={n}>{n}</option>)}</Select></Field>
            <Field label="Sort by">
              <Select value={sort} onChange={e => setSort(e.target.value)}>
                <option>Subscribers: high to low</option>
                <option>Revenue: high to low</option>
                <option>Affiliate fit: high to low</option>
                <option>Fastest growing</option>
              </Select>
            </Field>
            <div className="space-y-2 border-t border-line pt-3">
              {[
                { label: 'Sells digital products', value: products, set: setProducts },
                { label: 'Runs affiliate offers', value: affiliates, set: setAffiliates },
                { label: 'Affiliate-ready (fit 60+)', value: affReady, set: setAffReady },
                { label: 'Has an Instagram account', value: insta, set: setInsta },
              ].map(f => (
                <label key={f.label} className="flex cursor-pointer items-center gap-2 text-[0.8125rem]">
                  <input type="checkbox" checked={f.value} onChange={e => f.set(e.target.checked)} className="size-4 accent-[#6d4af5]" />
                  {f.label}
                </label>
              ))}
            </div>
            <Button variant="outline" size="sm" className="w-full" onClick={() => { setQ(''); setNiche('All niches'); setProducts(false); setAffiliates(false); setAffReady(false); setInsta(false); setSort('Subscribers: high to low') }}>
              Reset filters
            </Button>
          </div>
        </Card>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">{results.length} channels · {platform === 'youtube' ? 'YouTube' : 'Instagram'}</span>
            <span className="text-xs text-muted">{platform === 'youtube' && live ? `Live YouTube data · updated ${new Date(live.updatedAt || 0).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Sample data — replace with a real channel index'}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {results.map(c => { const fit = fits.get(c.id)!; return (
              <Card key={c.id} className="overflow-hidden p-0" onClick={() => setActive(c)}>
                <div className="h-24" style={{ background: c.gradient }} />
                <div className="-mt-6 px-4 pb-4">
                  <div className="mb-2 flex size-12 items-center justify-center rounded-xl border-4 border-white text-lg font-bold text-white shadow" style={{ background: c.gradient }}>
                    {c.name[0]}
                  </div>
                  <div className="flex items-center gap-1 text-sm font-bold">{c.name}<BadgeCheck className="size-3.5 text-brand" /></div>
                  <div className="text-xs text-muted">{c.handle} · {c.niche}</div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-panel px-2 py-1.5"><div className="text-muted">Subscribers</div><div className="font-bold">{nf.format(c.subs)}</div></div>
                    <div className="rounded-lg bg-panel px-2 py-1.5"><div className="text-muted">Est. revenue</div><div className="font-bold">{money(c.revenue)}</div></div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge tone="green"><TrendingUp className="size-2.5" />+{c.growth}%</Badge>
                    {c.sellsProducts && <Badge tone="brand">Products</Badge>}
                    {c.affiliates && <Badge>Affiliates</Badge>}
                    {c.hasInstagram && <Badge>IG</Badge>}
                  </div>
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-xs"><span className="text-muted">Affiliate fit</span><span className="font-bold">{fit.label} · {fit.score}</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-panel" role="img" aria-label={`Affiliate fit ${fit.score} out of 100`}><div className="h-full rounded-full bg-brand" style={{ width: `${fit.score}%` }} /></div>
                  </div>
                </div>
              </Card>
            ) })}
          </div>

          {results.length === 0 && (
            <Card className="p-10 text-center">
              <p className="text-sm font-medium">No channels match those filters.</p>
              <p className="mt-1 text-xs text-muted">Try clearing the niche or one of the toggles.</p>
            </Card>
          )}
        </div>
      </div>

      <Modal open={!!active} onClose={() => setActive(null)} width="max-w-xl">
        {active && (
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-xl text-lg font-bold text-white" style={{ background: active.gradient }}>{active.name[0]}</div>
              <div>
                <div className="flex items-center gap-1 text-lg font-bold">{active.name}<BadgeCheck className="size-4 text-brand" /></div>
                <div className="text-xs text-muted">{active.handle} · {active.platform === 'youtube' ? 'YouTube' : 'Instagram'}</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { l: 'Subscribers', v: nf.format(active.subs), i: Users },
                { l: 'Est. revenue', v: money(active.revenue), i: DollarSign },
                { l: 'Growth', v: `+${active.growth}%`, i: TrendingUp },
              ].map(s => (
                <div key={s.l} className="rounded-xl border border-line p-2.5">
                  <div className="flex items-center gap-1 text-xs uppercase tracking-wide text-muted"><s.i className="size-3" />{s.l}</div>
                  <div className="mt-0.5 text-sm font-bold">{s.v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2 text-[0.8125rem]">
              <Row l="Niche" v={active.niche} />
              <Row l="Monetisation" v={[active.sellsProducts && 'Own products', active.affiliates && 'Affiliate deals'].filter(Boolean).join(' · ') || 'AdSense only'} />
              <Row l="Repurposes to Instagram" v={active.hasInstagram ? 'Yes' : 'No'} />
              <Row l="Video style" v="Faceless narration over AI b-roll" />
              <Row l="Upload cadence" v="3–4 videos per week" />
            </div>
            <div className="mt-4 rounded-xl bg-panel p-3 text-xs text-muted">
              <b className="text-ink">Why it works:</b> evergreen search demand, low face-time dependency and a clear product upsell at the end of each video.
            </div>
            <div className="mt-4 rounded-xl border border-brand/30 bg-brand-soft/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold"><Target className="size-3.5 text-brand" />Promote like this channel</span>
                <Badge tone={channelFit(active).score >= 70 ? 'green' : channelFit(active).score >= 45 ? 'brand' : 'gray'}>Affiliate fit {channelFit(active).score} · {channelFit(active).label}</Badge>
              </div>
              <ul className="mt-2 space-y-1.5">
                {channelFit(active).signals.map(s => (
                  <li key={s} className="flex gap-2 text-xs leading-relaxed text-muted"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-700" />{s}</li>
                ))}
              </ul>
              <div className="mt-2.5 space-y-1">
                {channelFit(active).offers.map(o => (
                  <p key={o.category} className="text-xs text-muted"><b className="text-ink">{o.category}</b> · {o.payout}</p>
                ))}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button icon={<Play className="size-4" />} onClick={() => setActive(null)}>Study this channel</Button>
              <Button variant="outline" icon={<TrendingUp className="size-4" />} onClick={() => { setActive(null); nav(`/trend-finder?q=${encodeURIComponent(active.niche)}`) }}>Check the niche trend</Button>
              <Button variant="outline" icon={<ExternalLink className="size-4" />} onClick={() => setActive(null)}>Open channel</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function Row({ l, v }: { l: string; v: string }) {
  return <div className="flex items-center justify-between gap-3 border-b border-line pb-2"><span className="text-muted">{l}</span><span className={cn('max-w-[60%] text-right font-medium')}>{v}</span></div>
}
