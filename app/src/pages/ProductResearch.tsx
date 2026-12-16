import { useState } from 'react'
import { Link2, Sparkles, AlertTriangle, CheckCircle2, Gauge, Search, Store, Clock } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Progress, Stat, Tabs } from '../components/ui'
import { analyzeProduct, sleep } from '../lib/mock'

type Analysis = ReturnType<typeof analyzeProduct> & { url: string; at: number }

const seed: Analysis[] = [
  { url: 'https://the-dailee.com/meal-planner', ...analyzeProduct('https://the-dailee.com/meal-planner'), at: Date.now() - 86400000 * 4 },
  { url: 'https://notionology.com/templates', ...analyzeProduct('https://notionology.com/templates'), at: Date.now() - 86400000 * 9 },
]

export default function ProductResearch() {
  const [tab, setTab] = useState<'product' | 'competitor'>('product')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Analysis | null>(null)
  const [history, setHistory] = useState<Analysis[]>(seed)

  const run = async () => {
    if (!url.trim()) return
    setBusy(true)
    setResult(null)
    await sleep(1500)
    const a: Analysis = { url, ...analyzeProduct(url), at: Date.now() }
    setResult(a)
    setHistory(h => [a, ...h])
    setBusy(false)
  }

  return (
    <div>
      <PageHeader
        eyebrow="Research"
        title="Product & Competitor Research"
        sub="Paste a product or store URL and get a read on replication viability, saturation, pricing and where you could improve on it."
        right={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'product', label: 'Product Analyzer', icon: <Search className="size-3.5" /> }, { id: 'competitor', label: 'Competitor Analyzer', icon: <Store className="size-3.5" /> }]} />}
      />

      <Card className="p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <Field label={tab === 'product' ? 'Product URL' : 'Store or creator URL'} hint="Any public product, Gumroad, Shopify or Stan store page">
            <div className="relative">
              <Link2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && run()} placeholder="https://store.com/product" className="pl-9" />
            </div>
          </Field>
          <Button loading={busy} onClick={run} icon={<Sparkles className="size-4" />}>{busy ? 'Analyzing…' : 'Analyze'}</Button>
        </div>

        {busy && (
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="shimmer h-20 rounded-xl bg-panel" />)}
          </div>
        )}

        {result && !busy && (
          <div className="mt-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone="green"><CheckCircle2 className="size-3" />Analysis complete</Badge>
              <span className="truncate text-xs text-muted">{result.url}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Viability score" value={`${result.score}/100`} hint="Higher is easier to replicate" />
              <Stat label="Market saturation" value={result.saturation} hint={`${result.competitors} direct competitors`} />
              <Stat label="Demand index" value={result.demand} hint="Search + ad volume" />
              <Stat label="Typical price" value={result.price} hint="Median in this category" />
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-line p-4">
                <div className="mb-2 flex items-center gap-1.5 text-[0.8125rem] font-bold"><Gauge className="size-4 text-brand" />Score breakdown</div>
                {[['Demand', 78], ['Ease of replication', result.score], ['Differentiation room', 62], ['Price headroom', 55]].map(([l, v]) => (
                  <div key={String(l)} className="mt-2"><Progress value={Number(v)} label={String(l)} /></div>
                ))}
              </div>
              <div className="rounded-xl border border-line p-4">
                <div className="mb-2 flex items-center gap-1.5 text-[0.8125rem] font-bold"><AlertTriangle className="size-4 text-amber-500" />Gaps you could exploit</div>
                <ul className="space-y-2 text-xs text-muted">
                  {result.gaps.map(g => <li key={g} className="flex gap-2"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-brand" />{g}</li>)}
                </ul>
                <div className="mt-3 rounded-lg bg-brand-soft px-3 py-2 text-xs font-medium text-brand-dark">
                  Verdict: {result.verdict}
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>

      <Card className="mt-4 p-5">
        <div className="mb-3 flex items-center gap-2"><Clock className="size-4 text-muted" /><h2 className="text-sm font-bold">Past analyses</h2></div>
        <div className="divide-y divide-line">
          {history.map(h => (
            <button key={h.url + h.at} onClick={() => setResult(h)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-panel">
              <span className="flex size-8 items-center justify-center rounded-lg bg-panel text-brand"><Link2 className="size-4" /></span>
              <span className="min-w-0 flex-1 truncate text-[0.8125rem]">{h.url}</span>
              <Badge tone={h.saturation === 'Low' ? 'green' : h.saturation === 'High' ? 'red' : 'amber'}>{h.saturation}</Badge>
              <span className="w-12 text-right text-xs font-bold">{h.score}</span>
              <span className="hidden w-24 text-right text-xs text-muted sm:block">{new Date(h.at).toLocaleDateString()}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}
