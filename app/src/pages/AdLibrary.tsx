import { useMemo, useState } from 'react'
import { Megaphone, Play, Heart, MessageCircle, Filter, Sparkles } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Select, cn } from '../components/ui'
import { hashColor } from '../lib/mock'

type Ad = {
  id: string
  brand: string
  copy: string
  cta: string
  niche: string
  platform: 'Facebook' | 'Instagram' | 'TikTok'
  format: 'Video' | 'Image' | 'Carousel'
  days: number
  likes: number
  comments: number
}

const ads: Ad[] = [
  { id: 'a1', brand: 'The Dailee', copy: 'The meal planner that finally stuck. 12 weeks of dinners, one grocery list, zero decision fatigue.', cta: 'Shop now', niche: 'Planners', platform: 'Facebook', format: 'Video', days: 42, likes: 18400, comments: 912 },
  { id: 'a2', brand: 'Faith Gateway', copy: 'A 90-day prayer journal for women who want to slow down. Printable, instant download.', cta: 'Download', niche: 'Journals', platform: 'Instagram', format: 'Carousel', days: 27, likes: 9200, comments: 431 },
  { id: 'a3', brand: 'Notionology', copy: 'Your whole business in one Notion dashboard. 40+ templates, lifetime updates.', cta: 'Get template', niche: 'Templates', platform: 'Facebook', format: 'Image', days: 65, likes: 26800, comments: 1204 },
  { id: 'a4', brand: 'Stealth Health', copy: 'High-protein recipes that taste like takeout. 120 recipes, macro counted.', cta: 'Learn more', niche: 'Recipe ebooks', platform: 'TikTok', format: 'Video', days: 18, likes: 44100, comments: 2210 },
  { id: 'a5', brand: 'Budget Boss', copy: 'The spreadsheet that paid off $19k of debt. Automatic sinking funds.', cta: 'Shop now', niche: 'Spreadsheets', platform: 'Facebook', format: 'Video', days: 54, likes: 12600, comments: 703 },
  { id: 'a6', brand: 'Study Ritual', copy: 'The 6am study system — printable planner + focus timer + exam tracker.', cta: 'Download', niche: 'Printables', platform: 'Instagram', format: 'Image', days: 12, likes: 15800, comments: 640 },
  { id: 'a7', brand: 'Calm Kitchen', copy: '30 anti-inflammatory dinners in 30 minutes or less. Real ingredients only.', cta: 'Get the guide', niche: 'Recipe ebooks', platform: 'Facebook', format: 'Carousel', days: 88, likes: 21900, comments: 981 },
  { id: 'a8', brand: 'Creator OS', copy: 'Plan, script and post 30 days of faceless content in one afternoon.', cta: 'Start free', niche: 'Creator tools', platform: 'TikTok', format: 'Video', days: 9, likes: 37200, comments: 1804 },
  { id: 'a9', brand: 'The Forever Planner', copy: 'One planner for the whole year. Undated, hyperlinked, works on any tablet.', cta: 'Shop now', niche: 'Planners', platform: 'Instagram', format: 'Carousel', days: 33, likes: 7400, comments: 388 },
]

const niches = ['All niches', ...Array.from(new Set(ads.map(a => a.niche)))]

export default function AdLibrary() {
  const [niche, setNiche] = useState('All niches')
  const [platform, setPlatform] = useState('All platforms')
  const [format, setFormat] = useState('All formats')

  const rows = useMemo(() => ads.filter(a =>
    (niche === 'All niches' || a.niche === niche) &&
    (platform === 'All platforms' || a.platform === platform) &&
    (format === 'All formats' || a.format === format),
  ), [niche, platform, format])

  return (
    <div>
      <PageHeader
        eyebrow="Research"
        title="Ad Library"
        sub="Search live Meta, Instagram and TikTok ads from digital-product sellers. Sort by longevity — the longer an ad runs, the better it converts."
        right={<Badge tone="brand"><Megaphone className="size-3" />{ads.length} sample ads</Badge>}
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"><Filter className="size-3.5" />Filter</label>
          <Select value={niche} onChange={e => setNiche(e.target.value)} className="w-auto">{niches.map(n => <option key={n}>{n}</option>)}</Select>
          <Select value={platform} onChange={e => setPlatform(e.target.value)} className="w-auto">{['All platforms', 'Facebook', 'Instagram', 'TikTok'].map(p => <option key={p}>{p}</option>)}</Select>
          <Select value={format} onChange={e => setFormat(e.target.value)} className="w-auto">{['All formats', 'Video', 'Image', 'Carousel'].map(f => <option key={f}>{f}</option>)}</Select>
          <span className="ml-auto text-xs text-muted">{rows.length} ads</span>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(a => (
          <Card key={a.id} className="overflow-hidden p-0">
            <div className="relative aspect-[4/3] p-4" style={{ background: hashColor(a.id + a.brand) }}>
              <div className="flex h-full flex-col justify-between text-white">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-surface/15 px-2 py-0.5 text-xs font-semibold backdrop-blur">{a.format}</span>
                  <span className="rounded-full bg-black/25 px-2 py-0.5 text-xs font-semibold">Running {a.days}d</span>
                </div>
                {a.format === 'Video' && <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-surface/20 backdrop-blur"><Play className="ml-0.5 size-5" /></div>}
                <div className="text-xs leading-snug text-white/80 line-clamp-3">{a.copy}</div>
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-[0.8125rem] font-bold">{a.brand}</div>
                <Badge tone={a.days > 45 ? 'green' : a.days > 20 ? 'amber' : 'gray'}>{a.days > 45 ? 'Winner' : a.days > 20 ? 'Scaling' : 'Testing'}</Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted line-clamp-3">{a.copy}</p>
              <div className="mt-3 flex items-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1"><Heart className="size-3" />{(a.likes / 1000).toFixed(1)}k</span>
                <span className="inline-flex items-center gap-1"><MessageCircle className="size-3" />{a.comments}</span>
                <span className="ml-auto">{a.platform}</span>
              </div>
              <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => {}}>{a.cta}</Button>
            </div>
          </Card>
        ))}
      </div>

      {rows.length === 0 && (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium">No ads match those filters.</p>
        </Card>
      )}

      <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-brand-soft to-white p-4">
        <div className={cn('flex items-center gap-2 text-[0.8125rem]')}><Sparkles className="size-4 text-brand" /><span><b>Ad fatigue rule:</b> a winning creative usually dies at day 45–60. Clone the angle, not the creative.</span></div>
        <Button size="sm" variant="outline">Export board</Button>
      </Card>
    </div>
  )
}
