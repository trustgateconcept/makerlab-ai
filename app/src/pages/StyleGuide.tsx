import { useState } from 'react'
import { Check, Copy, Sparkles } from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Progress,
  Select, Stat, Tabs, Textarea, ToggleRow, cn,
} from '../components/ui'

/* ---- contrast helpers (pure, used to document the tokens) ---- */
const hexToRgb = (hex: string) => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
}
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4) })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (fg: string, bg: string) => {
  const a = lum(hexToRgb(fg)); const b = lum(hexToRgb(bg))
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

const tokens = [
  { name: 'ink', hex: '#14121f', use: 'Headings and primary text', on: '#ffffff' },
  { name: 'muted', hex: '#5f5b73', use: 'Body and secondary text', on: '#ffffff' },
  { name: 'subtle', hex: '#6f6b85', use: 'Meta, hints, placeholders', on: '#ffffff' },
  { name: 'field', hex: '#8f89a3', use: 'Form control borders', on: '#ffffff' },
  { name: 'brand', hex: '#6d4af5', use: 'Primary actions and links', on: '#ffffff' },
  { name: 'brand-dark', hex: '#5330d6', use: 'Brand text on soft fills', on: '#efeaff' },
  { name: 'canvas', hex: '#f7f6fb', use: 'App background', on: '#14121f' },
]

const type = [
  { cls: 'text-[2.125rem] font-bold leading-tight', px: 34, label: 'Page title', sample: 'Make the first video' },
  { cls: 'text-xl font-bold', px: 20, label: 'Section heading', sample: 'Compare capacity' },
  { cls: 'text-base font-semibold', px: 16, label: 'Card title', sample: 'Long-form video' },
  { cls: 'text-sm', px: 14, label: 'Body', sample: 'Script, narration and captions rendered together.' },
  { cls: 'text-[0.8125rem]', px: 13, label: 'Secondary', sample: 'Billed yearly, cancel anytime.' },
  { cls: 'text-xs font-semibold uppercase tracking-wide', px: 12, label: 'Meta / floor', sample: 'Most popular' },
]

export default function StyleGuide() {
  const [tab, setTab] = useState<'a' | 'b'>('a')
  const [modal, setModal] = useState(false)
  const [notify, setNotify] = useState(true)
  const [copied, setCopied] = useState('')

  const copy = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {})
    setCopied(hex)
  }

  return (
    <div className="pb-10">
      <PageHeader
        eyebrow="Design system"
        title="Style guide"
        sub="Every component at every size. Typography bottoms out at 12px, body text meets WCAG AA (4.5:1), and every control has a visible focus ring."
        right={<Badge tone="brand"><Sparkles className="size-3.5" />v1 tokens</Badge>}
      />

      {/* Colour */}
      <section className="mb-10">
        <h2 className="text-xl font-bold">Colour</h2>
        <p className="mt-1 text-sm text-muted">Contrast is calculated against the surface each token is used on.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tokens.map(t => {
            const ratio = contrast(t.hex, t.on)
            const pass = ratio >= 4.5
            return (
              <Card key={t.name} className="p-4">
                <button onClick={() => copy(t.hex)} className="flex w-full items-center gap-3 text-left" aria-label={`Copy ${t.hex}`}>
                  <span className="size-11 shrink-0 rounded-xl border border-black/10" style={{ background: t.hex }} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-semibold">{t.name}{copied === t.hex && <Check className="size-3.5 text-emerald-700" />}</span>
                    <span className="block font-mono text-[0.8125rem] text-muted">{t.hex}</span>
                  </span>
                  <Copy className="size-4 shrink-0 text-subtle" />
                </button>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                  <span className="text-[0.8125rem] text-muted">{t.use}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', pass ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800')}>
                    {ratio.toFixed(1)}:1
                  </span>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Type */}
      <section className="mb-10">
        <h2 className="text-xl font-bold">Type scale</h2>
        <p className="mt-1 text-sm text-muted">Six steps. Nothing renders below 12px.</p>
        <Card className="mt-4 divide-y divide-line">
          {type.map(t => (
            <div key={t.label} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <div className={cn('min-w-0', t.cls)}>{t.sample}</div>
              <div className="shrink-0 font-mono text-[0.8125rem] text-subtle">{t.label} · {t.px}px</div>
            </div>
          ))}
        </Card>
      </section>

      {/* Buttons */}
      <section className="mb-10">
        <h2 className="text-xl font-bold">Buttons</h2>
        <p className="mt-1 text-sm text-muted">Default height 44px. Small is 36px and reserved for dense toolbars; large is 48px.</p>
        <Card className="mt-4 space-y-5 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="soft">Soft</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="dark">Dark</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Working</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button variant="outline" disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge>Default</Badge>
            <Badge tone="brand">Brand</Badge>
            <Badge tone="green">Included</Badge>
            <Badge tone="amber">Limited</Badge>
            <Badge tone="red">Locked</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Tabs value={tab} onChange={setTab} tabs={[{ id: 'a', label: 'Trends' }, { id: 'b', label: 'Outliers' }]} />
            <span className="text-[0.8125rem] text-muted">Selected: {tab}</span>
          </div>
        </Card>
      </section>

      {/* Fields */}
      <section className="mb-10">
        <h2 className="text-xl font-bold">Form controls</h2>
        <p className="mt-1 text-sm text-muted">Labels are always visible. Placeholders meet the same contrast bar as body text.</p>
        <Card className="mt-4 grid gap-5 p-5 md:grid-cols-2">
          <Field label="Topic" hint="Be specific. Narrow topics make stronger hooks." htmlFor="sg-topic">
            <Input id="sg-topic" placeholder="Why the ocean is still unexplored" />
          </Field>
          <Field label="Format" htmlFor="sg-format">
            <Select id="sg-format" defaultValue="long">
              <option value="long">Long form · 16:9</option>
              <option value="short">Short · 9:16</option>
            </Select>
          </Field>
          <div className="md:col-span-2">
            <Field label="Script notes" hint="Optional. Used to steer tone and pacing." htmlFor="sg-notes">
              <Textarea id="sg-notes" placeholder="Open with a surprising number, then a promise." />
            </Field>
          </div>
          <ToggleRow label="Email me when a render finishes" hint="One message per job, never marketing." value={notify} onChange={setNotify} />
          <div className="rounded-xl border border-line p-3.5">
            <Progress value={64} label="Rendering" />
          </div>
        </Card>
      </section>

      {/* Surfaces */}
      <section className="mb-10">
        <h2 className="text-xl font-bold">Surfaces and feedback</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Videos this month" value="12 / 40" hint="Resets 1 Jan" />
          <Stat label="Render minutes" value="28" hint="1080p included" />
          <Stat label="Coach credits" value="184" hint="Fast mode" />
          <Stat label="Projects" value="7" hint="3 published" />
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <EmptyState title="Nothing here yet" sub="Generated videos, products and sites appear in History." action={<Button size="sm" variant="outline">Browse templates</Button>} />
          <Card className="flex flex-col justify-between gap-4 p-5">
            <div>
              <h3 className="text-base font-semibold">Dialog</h3>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">Escape closes it, focus is trapped by the browser, and the background scroll locks.</p>
            </div>
            <Button className="self-start" onClick={() => setModal(true)}>Open dialog</Button>
          </Card>
        </div>
      </section>

      <Modal open={modal} onClose={() => setModal(false)} label="Example dialog">
        <h3 className="text-lg font-bold">Example dialog</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">This is the same modal used by the upgrade prompts. It has a 44px close target and a labelled role.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModal(false)}>Cancel</Button>
          <Button onClick={() => setModal(false)}>Confirm</Button>
        </div>
      </Modal>
    </div>
  )
}
