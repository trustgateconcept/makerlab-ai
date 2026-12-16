import { useState } from 'react'
import { Globe2, ArrowRight, ArrowLeft, Check, ShoppingBag, Palette, User, Sparkles, Lock } from 'lucide-react'
import { Badge, Button, Card, Field, GradientArt, Input, PageHeader, Select, cn } from '../components/ui'
import { useApp } from '../lib/store'
import { sleep } from '../lib/mock'
import { UpgradeModal } from '../components/Upgrade'

const steps = ['Products', 'Audience', 'Style', 'Shopify', 'Generate']
const palettes = [
  { name: 'Sage & Sand', a: '#4f6b53', b: '#e8e0d0' },
  { name: 'Ink & Cream', a: '#1f2937', b: '#f6f1e7' },
  { name: 'Rose Clay', a: '#9c5252', b: '#f6e7e3' },
  { name: 'Midnight Violet', a: '#4c1d95', b: '#ede9fe' },
  { name: 'Citrus Pop', a: '#f59e0b', b: '#fffbeb' },
  { name: 'Ocean Glass', a: '#0e7490', b: '#ecfeff' },
]

export default function WebsiteMaker() {
  const { user, usage, spend, addHistory, toast } = useApp()
  const [step, setStep] = useState(1)
  const [niche, setNiche] = useState('Printable planners')
  const [storeName, setStoreName] = useState('Slow Sunday Studio')
  const [products, setProducts] = useState('2027 digital planner, meal planner, budget spreadsheet')
  const [audience, setAudience] = useState('Women 25–45 who journal and plan their week')
  const [palette, setPalette] = useState(palettes[0].name)
  const [font, setFont] = useState('Editorial serif')
  const [shopify, setShopify] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [upgrade, setUpgrade] = useState(false)

  const chosen = palettes.find(p => p.name === palette)!

  const generate = async () => {
    if (user?.plan === 'free' && usage.websiteBuilds <= 0) { setUpgrade(true); return }
    if (!spend('websiteBuilds')) { setUpgrade(true); return }
    setBusy(true)
    await sleep(1900)
    setBusy(false)
    setDone(true)
    addHistory({ type: 'website', title: storeName, status: 'ready', meta: `${palette} · Shopify theme` })
    toast('Store theme generated.', 'success')
  }

  const next = () => {
    if (step === 4) { setStep(5); generate(); return }
    setStep(s => Math.min(5, s + 1))
  }

  return (
    <div>
      <PageHeader
        eyebrow="Create"
        title="Website Maker"
        sub="Tell us what you sell. The AI builds a complete Shopify theme — sections, copy, imagery and colour scheme — ready to upload."
        right={<Badge tone={user?.plan === 'free' ? 'amber' : 'brand'}>{user?.plan === 'free' ? `${usage.websiteBuilds} free builds left` : 'Unlimited builds'}</Badge>}
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {steps.map((s, i) => {
          const n = i + 1
          return (
            <div key={s} className="flex items-center gap-2">
              <div className={cn('flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                n === step ? 'bg-brand text-white' : n < step ? 'bg-brand-soft text-brand-dark' : 'bg-panel text-muted')}>
                {n < step ? <Check className="size-3" /> : <span>{n}</span>}{s}
              </div>
              {i < steps.length - 1 && <div className="h-px w-4 bg-line" />}
            </div>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-5 md:p-7">
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold">Tell us what you sell</h2>
              <p className="mt-1 text-sm text-muted">This sets the product sections, collection structure and copy.</p>
              <div className="mt-5 space-y-4">
                <Field label="Niche"><Select value={niche} onChange={e => setNiche(e.target.value)}>{['Printable planners', 'Ebooks and guides', 'Notion templates', 'Digital art', 'Fitness programs', 'Journals'].map(x => <option key={x}>{x}</option>)}</Select></Field>
                <Field label="Store name"><Input value={storeName} onChange={e => setStoreName(e.target.value)} /></Field>
                <Field label="Products" hint="One per line or comma separated."><Input value={products} onChange={e => setProducts(e.target.value)} /></Field>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold">Who is it for?</h2>
              <p className="mt-1 text-sm text-muted">Audience drives tone, imagery and the hero headline.</p>
              <div className="mt-5 space-y-4">
                <Field label="Audience"><Input value={audience} onChange={e => setAudience(e.target.value)} /></Field>
                <Field label="Brand voice"><Select>{['Warm and calm', 'Bold and direct', 'Minimal and premium', 'Playful', 'Editorial'].map(x => <option key={x}>{x}</option>)}</Select></Field>
                <Field label="Hero headline (optional)"><Input placeholder="Let the AI write it" /></Field>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold">Pick a style</h2>
              <p className="mt-1 text-sm text-muted">You can change colours after generation.</p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {palettes.map(p => (
                  <button key={p.name} onClick={() => setPalette(p.name)}
                    className={cn('rounded-xl border p-2 text-left', palette === p.name ? 'border-brand ring-1 ring-brand' : 'border-line hover:border-field')}>
                    <div className="mb-1.5 flex h-10 overflow-hidden rounded-lg">
                      <div className="flex-1" style={{ background: p.a }} /><div className="flex-1" style={{ background: p.b }} />
                    </div>
                    <div className="text-xs font-semibold">{p.name}</div>
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <Field label="Type pairing"><Select value={font} onChange={e => setFont(e.target.value)}>{['Editorial serif', 'Modern sans', 'Soft rounded', 'High-contrast display'].map(x => <option key={x}>{x}</option>)}</Select></Field>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="text-xl font-bold">Connect Shopify</h2>
              <p className="mt-1 text-sm text-muted">Optional — you can download the theme and upload it manually instead.</p>
              <div className="mt-5 space-y-4">
                <Field label="Shopify store domain" hint="e.g. slow-sunday.myshopify.com"><Input value={shopify} onChange={e => setShopify(e.target.value)} placeholder="your-store.myshopify.com" /></Field>
                <div className="rounded-xl border border-line bg-panel p-3 text-xs text-muted">
                  <ShoppingBag className="mb-1 size-4 text-brand" />
                  The generated theme is a standard Shopify 2.0 theme: `layout/theme.liquid`, sections, snippets, product templates and a settings schema — downloadable as a .zip.
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              {busy ? (
                <div className="py-8 text-center">
                  <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Sparkles className="size-6 animate-pulse" /></div>
                  <h2 className="text-lg font-bold">Building your store</h2>
                  <p className="mt-1 text-sm text-muted">Writing copy, generating imagery and assembling theme sections…</p>
                  <div className="mx-auto mt-5 max-w-sm space-y-2">
                    {['Hero section', 'Featured collection', 'Product template', 'About + FAQ', 'Colour scheme', 'Theme zip'].map((x, i) => (
                      <div key={x} className="shimmer h-8 rounded-lg bg-panel" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              ) : done ? (
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Badge tone="green"><Check className="size-3" />Theme ready</Badge>
                      <h2 className="mt-2 text-xl font-bold">{storeName}</h2>
                      <p className="text-sm text-muted">{niche} · {palette} · {font}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => { setDone(false); setStep(1) }}>Start over</Button>
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {['Home', 'Product', 'Collection', 'About'].map((p, i) => (
                      <div key={p} className="overflow-hidden rounded-xl border border-line">
                        <GradientArt seed={storeName + p + i} ratio="aspect-[16/9]" />
                        <div className="px-3 py-2 text-xs font-medium">{p} template</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button icon={<Globe2 className="size-4" />} onClick={() => toast('theme.zip download started — mocked.', 'success')}>Download theme</Button>
                    <Button variant="outline" onClick={() => toast('Preview opened in a new tab — mocked.', 'success')}>Preview store</Button>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center">
                  <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Sparkles className="size-6" /></div>
                  <h2 className="text-lg font-bold">Ready to build</h2>
                  <p className="mt-1 text-sm text-muted">Everything is set. Generation takes a few seconds.</p>
                </div>
              )}
            </div>
          )}

          {step < 5 && (
            <div className="mt-7 flex items-center justify-between border-t border-line pt-4">
              <Button variant="ghost" disabled={step === 1} onClick={() => setStep(s => Math.max(1, s - 1))} icon={<ArrowLeft className="size-4" />}>Back</Button>
              <Button onClick={next}>{step === 4 ? 'Generate store' : 'Continue'}<ArrowRight className="size-4" /></Button>
            </div>
          )}
        </Card>

        <Card className="h-fit overflow-hidden p-0">
          <div className="flex items-center gap-1.5 border-b border-line px-3 py-2 text-xs text-muted">
            <span className="size-2 rounded-full bg-red-400" /><span className="size-2 rounded-full bg-amber-400" /><span className="size-2 rounded-full bg-emerald-400" />
            <span className="ml-2 truncate">{shopify || 'preview.myshopify.com'}</span>
          </div>
          <div className="p-4" style={{ background: chosen.b }}>
            <div className="rounded-xl bg-white/70 p-4 backdrop-blur">
              <div className="flex items-center justify-between text-xs" style={{ color: chosen.a }}>
                <span className="font-bold uppercase tracking-widest">{storeName || 'Your store'}</span>
                <span className="flex gap-2"><span>Shop</span><span>About</span><span>Cart</span></span>
              </div>
              <div className="mt-6 text-center">
                <h3 className="text-xl font-bold leading-tight" style={{ color: chosen.a }}>
                  {audience.includes('plan') ? 'Plan your week. Keep your calm.' : 'Made for the way you work.'}
                </h3>
                <p className="mx-auto mt-1.5 max-w-[240px] text-xs text-[#14121f]">Digital products designed for {audience.toLowerCase()}.</p>
                <div className="mt-3 inline-block rounded-lg px-3 py-1.5 text-xs font-semibold text-white" style={{ background: chosen.a }}>Shop the collection</div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map(i => (
                  <div key={i}>
                    <GradientArt seed={(products || 'product') + i} ratio="aspect-square" />
                    <div className="mt-1 truncate text-xs text-[#5f5b73]">{(products || 'Product').split(',')[i] ?? 'Product'}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#5f5b73]">
                <Palette className="size-2.5" />{palette} · {font} · <User className="size-2.5" />{audience.slice(0, 18)}…
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-line p-3 text-xs text-muted">
            <span><Lock className="mr-1 inline size-3" />Theme preview</span>
            <span>Shopify 2.0</span>
          </div>
        </Card>
      </div>

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}
