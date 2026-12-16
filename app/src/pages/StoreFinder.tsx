import { useMemo, useState } from 'react'
import { Search, Store, ExternalLink, ArrowUpDown, DollarSign } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Select, cn } from '../components/ui'
import { stores } from '../lib/data'

const nf = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const money = (n: number) => `$${nf.format(n)}`

export default function StoreFinder() {
  const [q, setQ] = useState('')
  const [channel, setChannel] = useState('Any channel')
  const [type, setType] = useState('Any product')
  const [blog, setBlog] = useState('Any')
  const [minRev, setMinRev] = useState('0')
  const [sort, setSort] = useState<'revenue' | 'subs' | 'products'>('revenue')

  const types = useMemo(() => ['Any product', ...Array.from(new Set(stores.map(s => s.focus.split(' ')[0])))], [])

  const rows = useMemo(() => {
    let r = [...stores]
    if (q.trim()) {
      const s = q.toLowerCase()
      r = r.filter(x => x.name.toLowerCase().includes(s) || x.domain.includes(s) || x.focus.toLowerCase().includes(s))
    }
    if (channel !== 'Any channel') r = r.filter(x => x.channels.includes(channel))
    if (type !== 'Any product') r = r.filter(x => x.focus.toLowerCase().startsWith(type.toLowerCase()))
    if (blog !== 'Any') r = r.filter(x => (blog === 'Has blog') === x.blog)
    r = r.filter(x => x.revenue >= Number(minRev || 0))
    return r.sort((a, b) => sort === 'revenue' ? b.revenue - a.revenue : sort === 'subs' ? (b.subs ?? 0) - (a.subs ?? 0) : b.products - a.products)
  }, [q, channel, type, blog, minRev, sort])

  const totalRev = rows.reduce((a, s) => a + s.revenue, 0)

  return (
    <div>
      <PageHeader
        eyebrow="Research"
        title="Store Finder"
        sub="Browse digital-product stores and filter them by niche, marketing channel and estimated revenue."
        right={<Badge tone="brand"><Store className="size-3" />{stores.length} stores · {money(totalRev)}/mo tracked</Badge>}
      />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="md:col-span-2">
            <Field label="Keyword">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Store, domain or niche" className="pl-9" />
              </div>
            </Field>
          </div>
          <Field label="Marketing channel"><Select value={channel} onChange={e => setChannel(e.target.value)}>{['Any channel', 'Meta', 'Google', 'Instagram', 'YouTube', 'TikTok', 'Blog'].map(c => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Product type"><Select value={type} onChange={e => setType(e.target.value)}>{types.map(t => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Blog"><Select value={blog} onChange={e => setBlog(e.target.value)}>{['Any', 'Has blog', 'No blog'].map(b => <option key={b}>{b}</option>)}</Select></Field>
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Min. monthly revenue">
              <Select value={minRev} onChange={e => setMinRev(e.target.value)}>
                {['0', '25000', '50000', '100000', '200000'].map(v => <option key={v} value={v}>{v === '0' ? 'Any' : money(Number(v))}</option>)}
              </Select>
            </Field>
            <Field label="Sort by">
              <Select value={sort} onChange={e => setSort(e.target.value as typeof sort)}>
                <option value="revenue">Revenue: high to low</option>
                <option value="subs">Subscribers: high to low</option>
                <option value="products">Product count</option>
              </Select>
            </Field>
          </div>
          <span className="text-xs text-muted">{rows.length} matching stores</span>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[0.8125rem]">
            <thead className="bg-panel text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Store</th>
                <th className="px-4 py-3 font-semibold">Product focus</th>
                <th className="px-4 py-3 font-semibold">Channels</th>
                <th className="px-4 py-3 font-semibold">Blog</th>
                <th className="px-4 py-3 text-right font-semibold"><span className="inline-flex items-center gap-1">Subs<ArrowUpDown className="size-3" /></span></th>
                <th className="px-4 py-3 text-right font-semibold">Products</th>
                <th className="px-4 py-3 text-right font-semibold">Est. revenue</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map(s => (
                <tr key={s.id} className="hover:bg-panel">
                  <td className="px-4 py-3">
                    <div className="font-semibold">{s.name}</div>
                    <div className="text-xs text-muted">{s.domain}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{s.focus}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">{s.channels.map(c => <Badge key={c}>{c}</Badge>)}</div>
                  </td>
                  <td className="px-4 py-3">{s.blog ? <Badge tone="green">Yes</Badge> : <span className="text-xs text-muted">—</span>}</td>
                  <td className="px-4 py-3 text-right font-medium">{s.subs ? nf.format(s.subs) : '—'}</td>
                  <td className="px-4 py-3 text-right">{s.products}</td>
                  <td className={cn('px-4 py-3 text-right font-bold', s.revenue > 100000 ? 'text-emerald-700' : 'text-ink')}>
                    <span className="inline-flex items-center gap-0.5"><DollarSign className="size-3 text-muted" />{nf.format(s.revenue)}</span>
                  </td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant="ghost" icon={<ExternalLink className="size-3.5" />} onClick={() => {}} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <div className="p-10 text-center text-sm text-muted">No stores match those filters.</div>}
      </Card>

      <p className="mt-3 text-xs text-muted">Revenue figures are modelled estimates from public signals (traffic, ad spend, product price), not reported numbers.</p>
    </div>
  )
}
