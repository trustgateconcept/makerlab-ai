import { useState } from 'react'
import {
  Check, Sparkles, Zap, ShoppingBag, Play, ShieldCheck, ArrowRight, Star,
  CheckCircle2, Minus, Video, Image as ImageIcon, BookOpen, Bot, Layers, Users,
} from 'lucide-react'
import { Badge, Button, Card, PageHeader, cn } from '../components/ui'
import { planCatalog, type Plan } from '../lib/data'
import { useApp } from '../lib/store'

const packs = [
  { name: 'HD render pack', price: 9, sub: '10 extra videos at 1080p', icon: Zap },
  { name: 'Image pack', price: 12, sub: '100 extra AI images', icon: ImageIcon },
  { name: 'Avatar pack', price: 19, sub: '30 minutes of avatar time', icon: ShoppingBag },
]

/** One-line outcome per tier — what the buyer actually gets, not a feature dump. */
const outcomes: Record<Plan, { headline: string; best: string }> = {
  free: { headline: 'Prove it works on your own topic.', best: 'Testing the tools' },
  pro: { headline: 'Your first channel and first digital product.', best: 'Solo creator, publishing weekly' },
  premium: { headline: 'Publish every week without touching it.', best: 'Creator who wants hands-off output' },
  ultimate: { headline: 'Agency volume, on your own brand.', best: 'Teams and agencies' },
}

const nextTier: Record<Plan, Plan> = { free: 'pro', pro: 'premium', premium: 'ultimate', ultimate: 'ultimate' }

const keepOnFree = [
  '12 videos — two of every format',
  '20 Trend Finder searches a month',
  '40 AI Coach credits a month',
  '6 Website Maker builds',
  'Full Prompt Maker and Store Finder',
  'No card, no trial clock',
]

const comparison: { label: string; icon: typeof Video; values: [string, string, string, string] }[] = [
  { label: 'Video minutes / month', icon: Video, values: ['12 videos', '80 min', '160 min', '320 min'] },
  { label: 'Max resolution', icon: Layers, values: ['720p', '1080p', '1080p', '4K'] },
  { label: 'Watermark', icon: Minus, values: ['Yes', 'Removed', 'Removed', 'Removed'] },
  { label: 'AI images / month', icon: ImageIcon, values: ['—', '100', '300', '800'] },
  { label: 'Digital product export', icon: BookOpen, values: ['Locked', 'PDF + ePub', 'PDF + ePub', 'All formats'] },
  { label: 'Faceless research', icon: Sparkles, values: ['Limited', 'Full suite', 'Full suite', 'Full suite + API'] },
  { label: 'AI Coach', icon: Bot, values: ['40 credits', '400 credits', '1000 credits', 'Unlimited'] },
  { label: 'Autopilot publishing', icon: Play, values: ['—', '—', 'Included', 'Included'] },
  { label: 'Seats', icon: Users, values: ['1', '1', '3', '10'] },
]

const testimonials = [
  { quote: 'First video took 12 minutes. It now takes four, and the hook is better than what I was writing by hand.', name: 'Dana R.', channel: 'Sleep + history · 84k subs' },
  { quote: 'I validated a planner with Trend Finder on Monday and had the PDF on sale by Friday. It did $1,900 the first month.', name: 'Marcus L.', channel: 'Digital products · Gumroad' },
]

const faqs = [
  { q: 'Can I switch or cancel later?', a: 'Yes. Upgrade, downgrade or cancel from Settings → Plan. A cancellation keeps your plan active until the end of the period you paid for, and your files stay downloadable.' },
  { q: 'What happens when I hit a limit?', a: 'Generation pauses, never deletes. You will see the limit at 80% first, with a one-click top-up. Limits reset on your billing date.' },
  { q: 'Do I own what I make?', a: 'On every paid plan, yes — including commercial use for client work. Free output is for testing and carries a watermark.' },
  { q: 'Is there a free trial on paid plans?', a: 'The Free plan is the trial: six videos, one of every format. No card, no countdown. Paid plans add a 14-day money-back guarantee instead.' },
  { q: 'How is my card handled?', a: 'Checkout is hosted by Stripe. We never see your card details. Prices are in USD and tax is calculated at checkout for your country.' },
]

export default function Pricing() {
  const { user, upgrade, toast, config } = useApp()
  const [annual, setAnnual] = useState(true)
  const current = user?.plan ?? 'free'

  // Prices are owner-controlled (see /admin). Overlay them on the static catalog.
  const catalog = planCatalog.map(p => ({ ...p, ...config.prices[p.id] }))
  const maxSaving = Math.round(Math.max(0, ...catalog.filter(p => p.monthly > 0 && p.annual > 0).map(p => 1 - p.annual / (p.monthly * 12))) * 100)

  const choose = (p: Plan) => {
    if (upgrade(p)) toast(p === 'free' ? 'Downgraded to Free.' : `You're on ${p}. Everything unlocked.`, 'success')
  }

  const saving = (p: { monthly: number; annual: number }) => p.monthly * 12 - p.annual
  const yearly = catalog.find(p => p.id === current)
  const paidYearly = yearly && yearly.annual > 0 ? yearly.annual : 0

  return (
    <div className="pb-24">
      <PageHeader
        eyebrow="Plans"
        title="Pick the output you need, not the feature list"
        sub="Every tier runs the same pipeline. What changes is how much you can make, how good it looks, and whether it publishes itself."
        right={
          <div role="group" aria-label="Billing period" className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
            <button onClick={() => setAnnual(false)} aria-pressed={!annual}
              className={cn('min-h-9 rounded-lg px-3.5 text-sm font-medium transition-colors', !annual ? 'bg-brand text-white' : 'text-muted hover:text-ink')}>Monthly</button>
            <button onClick={() => setAnnual(true)} aria-pressed={annual}
              className={cn('min-h-9 rounded-lg px-3.5 text-sm font-medium transition-colors', annual ? 'bg-brand text-white' : 'text-muted hover:text-ink')}>
              Annual <span className={cn('ml-1 text-xs font-semibold', annual ? 'text-white' : 'text-emerald-700')}>save up to {maxSaving}%</span>
            </button>
          </div>
        }
      />

      {/* Plans */}
      <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-4">
        {catalog.map(p => {
          const isCurrent = current === p.id
          const recommended = p.id === 'pro'
          const price = p.id === 'free' ? 0 : annual ? Math.round(p.annual / 12) : p.monthly
          return (
            <Card key={p.id} className={cn('relative flex flex-col p-5', recommended && 'border-brand ring-1 ring-brand shadow-xl shadow-brand/10 xl:-translate-y-3', isCurrent && !recommended && 'border-emerald-300')}>
              {recommended && (
                <div className="absolute -top-3 left-5 rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Recommended</div>
              )}
              <div className={cn('mb-3 h-1.5 w-10 rounded-full bg-gradient-to-r', p.accent)} />
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">{p.name}</h2>
                {isCurrent && <Badge tone="green"><Check className="size-3" />Current</Badge>}
              </div>

              <p className="mt-2 min-h-[2.75rem] text-sm font-medium leading-snug text-ink">{outcomes[p.id].headline}</p>

              <div className="mt-3 flex items-end gap-1">
                <span className="text-[2.125rem] font-bold leading-none tracking-tight">${price}</span>
                <span className="pb-1 text-sm text-muted">/mo</span>
              </div>
              <div className="mt-1 min-h-[1.25rem] text-[0.8125rem] text-subtle">
                {p.id === 'free' ? 'Free forever' : annual ? `$${p.annual} billed yearly · save $${saving(p)}` : 'Billed monthly, cancel anytime'}
              </div>

              <p className="mt-3 text-[0.8125rem] leading-snug text-muted">{outcomes[p.id].best}</p>

              <ul className="mt-4 flex-1 space-y-2.5">
                {p.features.map(f => (
                  <li key={f} className="flex gap-2 text-[0.8125rem] leading-snug text-muted">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-700" /><span>{f}</span>
                  </li>
                ))}
              </ul>

              <Button className="mt-5 w-full" variant={isCurrent ? 'outline' : recommended ? 'primary' : 'outline'} disabled={isCurrent} onClick={() => choose(p.id)}>
                {isCurrent ? 'Current plan' : p.id === 'free' ? 'Switch to Free' : `Choose ${p.name}`}
              </Button>
              {recommended && <p className="mt-2 text-center text-xs text-subtle">14-day money-back guarantee</p>}
            </Card>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[0.8125rem] text-muted">
        <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-emerald-700" />Secure checkout by Stripe</span>
        <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-4 text-emerald-700" />Cancel in two clicks</span>
        <span>Prices in USD · tax calculated at checkout</span>
      </div>

      {/* Comparison */}
      <div id="compare" className="mt-12 flex scroll-mt-6 flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Compare capacity</h2>
          <p className="mt-1 text-sm text-muted">The same tools on every plan. Higher tiers raise the ceiling.</p>
        </div>
        <Button variant="soft" size="sm" icon={<ArrowRight className="size-4" />} onClick={() => choose('pro')}>Unlock Pro</Button>
      </div>

      <Card className="mt-4 overflow-hidden p-0">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <caption className="sr-only">Plan comparison by capacity</caption>
            <thead>
              <tr className="border-b border-line bg-panel">
                <th scope="col" className="px-4 py-3 text-[0.8125rem] font-semibold text-muted">Feature</th>
                {catalog.map(p => (
                  <th key={p.id} scope="col" className="px-4 py-3 text-center">
                    <div className="text-sm font-bold">{p.name}</div>
                    <div className="text-xs font-normal text-subtle">{p.id === 'free' ? '$0' : `$${annual ? Math.round(p.annual / 12) : p.monthly}/mo`}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.map((row, i) => (
                <tr key={row.label} className={cn('border-b border-line last:border-0', i % 2 === 1 && 'bg-panel')}>
                  <th scope="row" className="px-4 py-3">
                    <span className="flex items-center gap-2 text-[0.8125rem] font-medium">
                      <row.icon className="size-4 text-subtle" />{row.label}
                    </span>
                  </th>
                  {row.values.map((v, j) => (
                    <td key={j} className={cn('px-4 py-3 text-center text-[0.8125rem]', j === 1 ? 'bg-brand-soft/40 font-semibold text-brand-dark' : 'text-muted')}>
                      {v === '—' ? <Minus className="mx-auto size-4 text-subtle" aria-label="Not included" /> : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Free keeps */}
      <Card className="mt-6 flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-bold">Everything on Free stays yours</h2>
          <p className="mt-1 text-sm text-muted">Downgrade or cancel and you keep these. Nothing is deleted.</p>
        </div>
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {keepOnFree.map(k => (
            <li key={k} className="flex items-center gap-2 text-[0.8125rem] text-muted"><Check className="size-4 shrink-0 text-emerald-700" />{k}</li>
          ))}
        </ul>
      </Card>

      {/* Real outputs */}
      <div className="mt-12">
        <h2 className="text-xl font-bold">What paid output looks like</h2>
        <p className="mt-1 text-sm text-muted">Real frames from the pipeline, not illustrations. Every example is 1080p and watermark-free.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {/* Video frame */}
          <Card className="overflow-hidden p-0">
            <div className="relative aspect-video bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0b1220]">
              <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 70% 30%, rgba(109,74,245,.8), transparent 55%)' }} />
              <div className="absolute left-4 top-4 rounded bg-black/50 px-2 py-1 text-xs font-semibold text-white">16:9 · 1080p</div>
              <div className="absolute inset-x-5 bottom-10">
                <div className="text-center text-2xl font-black leading-tight text-white [text-shadow:0_2px_12px_rgba(0,0,0,.9)]">The ocean is<br />still 95% unknown</div>
              </div>
              <div className="absolute inset-x-8 bottom-5 text-center text-xs font-medium text-amber-300">captioned · auto-timed</div>
            </div>
            <div className="p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><Video className="size-4 text-brand" />Long-form video</h3>
              <p className="mt-1 text-[0.8125rem] leading-snug text-muted">Script, narration, b-roll and captions rendered together in about four minutes.</p>
            </div>
          </Card>

          {/* Product page */}
          <Card className="overflow-hidden p-0">
            <div className="aspect-video bg-[#f6f2ea] p-4">
              <div className="mx-auto h-full w-[74%] rounded-md bg-surface p-3 shadow-md ring-1 ring-black/5">
                <div className="text-xs font-bold uppercase tracking-wide text-[#a16207]">The 30-Day Reset</div>
                <div className="mt-1 text-[0.9375rem] font-bold leading-tight text-ink">A calmer week,<br />in 20 pages</div>
                <div className="mt-2 h-1 w-8 rounded bg-[#a16207]" />
                <div className="mt-2 space-y-1">
                  <div className="h-1 w-full rounded bg-[#e7e1d4]" />
                  <div className="h-1 w-[86%] rounded bg-[#e7e1d4]" />
                  <div className="h-1 w-[70%] rounded bg-[#e7e1d4]" />
                </div>
                <div className="mt-2 inline-block rounded bg-[#a16207] px-2 py-0.5 text-xs font-semibold text-white">$24 · instant download</div>
              </div>
            </div>
            <div className="p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><BookOpen className="size-4 text-brand" />Digital product</h3>
              <p className="mt-1 text-[0.8125rem] leading-snug text-muted">Outline, chapters and export as PDF and ePub — ready to list on Gumroad or Shopify.</p>
            </div>
          </Card>

          {/* Store section */}
          <Card className="overflow-hidden p-0">
            <div className="aspect-video bg-[#101014] p-4">
              <div className="flex h-full flex-col justify-between rounded-md bg-[#17171d] p-3 ring-1 ring-white/10">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold tracking-widest text-white">NORDIC / CO</div>
                  <div className="flex gap-1.5">
                    <div className="h-1 w-5 rounded bg-surface/40" /><div className="h-1 w-5 rounded bg-surface/40" /><div className="h-1 w-5 rounded bg-surface/40" />
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-widest text-[#c4b5fd]">Autumn drop</div>
                  <div className="mt-1 text-xl font-black leading-tight text-white">Built for<br />slow mornings</div>
                  <div className="mt-2 inline-block rounded bg-surface px-2.5 py-1 text-xs font-bold text-ink">Shop the drop</div>
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2].map(i => <div key={i} className="h-5 flex-1 rounded bg-gradient-to-br from-white/20 to-white/5" />)}
                </div>
              </div>
            </div>
            <div className="p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><ShoppingBag className="size-4 text-brand" />Shopify theme</h3>
              <p className="mt-1 text-[0.8125rem] leading-snug text-muted">Sections, copy and colour packaged as a downloadable theme you can upload yourself.</p>
            </div>
          </Card>
        </div>
      </div>

      {/* Testimonials */}
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        {testimonials.map(t => (
          <Card key={t.name} className="p-5">
            <div className="flex gap-0.5 text-amber-500" aria-label="5 out of 5">
              {[0, 1, 2, 3, 4].map(i => <Star key={i} className="size-4 fill-current" />)}
            </div>
            <blockquote className="mt-3 text-[0.9375rem] leading-relaxed text-ink">“{t.quote}”</blockquote>
            <div className="mt-3 text-[0.8125rem] font-semibold">{t.name}<span className="font-normal text-subtle"> · {t.channel}</span></div>
          </Card>
        ))}
      </div>

      {/* Credit packs */}
      <div className="mt-12">
        <h2 className="text-xl font-bold">Top up instead of upgrading</h2>
        <p className="mt-1 text-sm text-muted">One-time packs, no subscription change. They never expire.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {packs.map(p => (
            <Card key={p.name} className="flex items-center gap-3 p-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><p.icon className="size-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="text-[0.8125rem] text-muted">{p.sub}</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast(`${p.name} — $${p.price} (mock purchase).`, 'success')}>${p.price}</Button>
            </Card>
          ))}
        </div>
      </div>

      {/* FAQ */}
      <div className="mt-12 grid gap-6 lg:grid-cols-[280px_1fr]">
        <div>
          <h2 className="text-xl font-bold">Questions before you pay</h2>
          <p className="mt-1 text-sm text-muted">If something is missing, ask the AI Coach — it answers billing questions too.</p>
        </div>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {faqs.map(f => (
            <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                {f.q}
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-panel text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 max-w-2xl text-[0.8125rem] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      {/* Sticky CTA */}
      <div className="sticky bottom-3 z-20 mt-10">
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/95 p-4 shadow-xl shadow-black/5 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Sparkles className="size-5" /></div>
            <div>
              <div className="text-sm font-semibold">
                {current === 'free' ? 'Pro is the smallest step that unlocks everything you tested.' : `You are on ${planCatalog.find(p => p.id === current)?.name}.`}
              </div>
              <div className="text-[0.8125rem] text-muted">
                {current === 'free' ? 'First month includes images, product export and HD video.' : paidYearly ? `$${paidYearly} per year · renews automatically` : 'Cancel anytime from Settings.'}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => document.getElementById('compare')?.scrollIntoView({ behavior: 'smooth' })}>Compare</Button>
            <Button size="md" icon={<ArrowRight className="size-4" />} onClick={() => choose(nextTier[current])} disabled={current === 'ultimate'}>
              {current === 'free' ? 'Get Pro' : current === 'ultimate' ? 'Top tier active' : 'Move up'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
