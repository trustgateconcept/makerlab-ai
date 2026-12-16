import { useState } from 'react'
import { BookOpen, Play, ChevronRight, Search, Video, Image as ImageIcon, TrendingUp, ShoppingBag, Bot } from 'lucide-react'
import { Badge, Card, Input, PageHeader, cn } from '../components/ui'
import { GradientArt } from '../components/ui'

const guides = [
  {
    id: 'start', title: 'Start here', icon: Play, minutes: 4,
    body: [
      'The dashboard is split into three jobs: create something, research a niche, or automate publishing.',
      'Every creator tool opens a wizard. Your progress is kept locally, so you can leave and come back.',
      'Free includes one video of each format — enough to test the pipeline before paying.',
    ],
  },
  {
    id: 'video', title: 'Make your first video', icon: Video, minutes: 6,
    body: [
      'Choose a format. Long form is 16:9 up to eight minutes; Shorts are 9:16 and under sixty seconds.',
      'Write one clear topic. The narrower it is, the better the hook and the easier it is to rank.',
      'Generate the script, then pick a voice and a visual style. Captions and music are the last two choices.',
      'Render, preview, then download the MP4 or the .srt captions.',
    ],
  },
  {
    id: 'images', title: 'Thumbnails and channel art', icon: ImageIcon, minutes: 3,
    body: [
      'Image Maker is included from Pro. Prompt once and get a set of variations in the same style.',
      'Thumbnails are judged at 168px wide — keep one bold shape and three to five words.',
      'Save a character if you need the same face across scenes or episodes.',
    ],
  },
  {
    id: 'research', title: 'Find a niche worth building', icon: TrendingUp, minutes: 5,
    body: [
      'Trend Finder shows whether search interest is rising, flat or fading over twelve months.',
      'Outliers flag videos beating their channel median by 2× or more — copy the angle, not the video.',
      'Faceless Finder shows who is already winning, and what they sell or promote.',
      'Store Finder and the analyzers tell you whether a product is worth building before you spend a week on it.',
    ],
  },
  {
    id: 'products', title: 'Make and sell a digital product', icon: ShoppingBag, minutes: 5,
    body: [
      'Start with an outcome, not a format: “a 30-day reset” beats “a 20-page PDF”.',
      'Product Maker gives you chapters, page counts and an editor to refine each section.',
      'Website Maker turns the product into a Shopify theme — sections, copy, imagery and colour.',
      'Price the smallest sellable version at $17–$27 and validate before expanding.',
    ],
  },
  {
    id: 'coach', title: 'Use the AI Coach well', icon: Bot, minutes: 2,
    body: [
      'Ask for a decision, not an essay: “pick one of these three niches and justify it in five bullets”.',
      'Paste your current title or hook and ask for five stronger variants.',
      'Fast mode answers in under a second; Deep mode is better for multi-step plans.',
    ],
  },
]

export default function Tutorial() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState('start')

  const rows = guides.filter(g => g.title.toLowerCase().includes(q.toLowerCase()) || g.body.join(' ').toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <PageHeader
        eyebrow="Docs"
        title="Tutorial"
        sub="Short, practical guides for every part of the suite."
        right={<Badge tone="brand"><BookOpen className="size-3" />{guides.length} guides</Badge>}
      />

      <Card className="relative mb-4 overflow-hidden p-0">
        <GradientArt seed="tutorial-hero" ratio="h-40" />
        <div className="absolute inset-0 flex flex-col justify-center bg-black/30 p-6 text-white">
          <h2 className="text-xl font-bold">New here? Start with the 4-minute tour.</h2>
          <p className="mt-1 max-w-lg text-[0.8125rem] text-white/80">From topic to rendered video, then research a niche and package a product to sell.</p>
        </div>
      </Card>

      <div className="relative mb-4 max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search the guides" className="pl-9" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card className="h-fit p-2">
          {rows.map(g => (
            <button key={g.id} onClick={() => setOpen(g.id)}
              className={cn('mb-0.5 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.8125rem]', open === g.id ? 'bg-brand-soft font-semibold text-brand-dark' : 'text-muted hover:bg-black/[.04] hover:text-ink')}>
              <g.icon className="size-4" /><span className="flex-1">{g.title}</span><span className="text-xs">{g.minutes}m</span>
            </button>
          ))}
          {rows.length === 0 && <div className="p-4 text-center text-xs text-muted">No guides match.</div>}
        </Card>

        <div className="space-y-4">
          {rows.length > 0 && (
            <Card className="p-5 md:p-7">
              {(() => {
                const g = rows.find(x => x.id === open) ?? rows[0]
                return (
                  <>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand"><g.icon className="size-3.5" />{g.minutes} min read</div>
                    <h2 className="mt-1.5 text-xl font-bold">{g.title}</h2>
                    <ol className="mt-4 space-y-3">
                      {g.body.map((b, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{i + 1}</span>
                          <p className="text-[0.8125rem] leading-relaxed text-muted">{b}</p>
                        </li>
                      ))}
                    </ol>
                  </>
                )
              })()}
            </Card>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {guides.slice(0, 4).map(g => (
              <Card key={g.id} className="flex items-center gap-3 p-4" onClick={() => setOpen(g.id)}>
                <div className="flex size-9 items-center justify-center rounded-lg bg-panel text-brand"><g.icon className="size-4" /></div>
                <div className="min-w-0 flex-1"><div className="text-[0.8125rem] font-semibold">{g.title}</div><div className="text-xs text-muted">{g.minutes} min</div></div>
                <ChevronRight className="size-4 text-muted" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
