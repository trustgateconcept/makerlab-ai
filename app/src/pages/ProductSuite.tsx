import { useNavigate } from 'react-router-dom'
import { BookOpen, Globe2, Store, FlaskConical, Target, Megaphone, ArrowRight, Layers } from 'lucide-react'
import { Badge, Button, Card, PageHeader } from '../components/ui'
import { useApp } from '../lib/store'

const cards = [
  { to: '/product-maker', icon: BookOpen, title: 'Product Maker', sub: 'Turn an idea into a finished ebook, planner or spreadsheet with AI, ready to sell.', cta: 'Make a product', tone: 'from-emerald-500/15 to-teal-500/5' },
  { to: '/website-maker', icon: Globe2, title: 'Website Maker', sub: 'Generate a complete Shopify store theme with AI imagery, copy and a colour scheme.', cta: 'Build a store', tone: 'from-amber-500/15 to-orange-500/5' },
  { to: '/store-finder', icon: Store, title: 'Store Finder', sub: 'Browse digital-product stores and filter by niche, marketing channel and revenue.', cta: 'Find stores', tone: 'from-sky-500/15 to-blue-500/5' },
  { to: '/product-research', icon: FlaskConical, title: 'Product Analyzer', sub: 'Paste any product URL and get a read on replication viability and saturation.', cta: 'Analyze a product', tone: 'from-violet-500/15 to-purple-500/5' },
  { to: '/product-research', icon: Target, title: 'Competitor Analyzer', sub: 'Break down a competitor store: product range, pricing, positioning and gaps.', cta: 'Analyze a competitor', tone: 'from-rose-500/15 to-pink-500/5' },
  { to: '/ad-library', icon: Megaphone, title: 'Ad Library', sub: 'See the live ads digital-product sellers are scaling right now, with longevity scores.', cta: 'Browse ads', tone: 'from-fuchsia-500/15 to-purple-500/5' },
]

export default function ProductSuite() {
  const nav = useNavigate()
  const { history } = useApp()
  const made = history.filter(h => ['ebook', 'planner', 'spreadsheet', 'journal', 'workbook'].includes(h.type))

  return (
    <div>
      <PageHeader
        eyebrow="Create"
        title="Digital Product Suite"
        sub="Everything for digital products in one place. Find an idea that sells, make it, and build the store to sell it from."
        right={<Badge tone="brand"><Layers className="size-3" />6 tools</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(c => (
          <Card key={c.title} className="group flex flex-col p-5">
            <div className={`mb-3 flex size-11 items-center justify-center rounded-xl bg-gradient-to-br ${c.tone} text-brand`}><c.icon className="size-5" /></div>
            <h2 className="text-[0.9375rem] font-bold">{c.title}</h2>
            <p className="mt-1 flex-1 text-xs leading-relaxed text-muted">{c.sub}</p>
            <Button size="sm" variant="soft" className="mt-4 w-fit" onClick={() => nav(c.to)}>{c.cta}<ArrowRight className="size-3.5" /></Button>
          </Card>
        ))}
      </div>

      <Card className="mt-5 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold">Recently made</h2>
          <button onClick={() => nav('/history')} className="text-xs font-medium text-brand hover:underline">Open history</button>
        </div>
        {made.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line p-6 text-center text-[0.8125rem] text-muted">
            Nothing yet — <button onClick={() => nav('/product-maker')} className="font-medium text-brand hover:underline">make your first product</button>.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {made.slice(0, 5).map(m => (
              <div key={m.id} className="flex items-center gap-3 py-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-panel text-brand"><BookOpen className="size-4" /></span>
                <div className="min-w-0 flex-1"><div className="truncate text-[0.8125rem] font-medium">{m.title}</div><div className="text-xs capitalize text-muted">{m.type} · {m.meta}</div></div>
                <Badge tone="green">{m.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
