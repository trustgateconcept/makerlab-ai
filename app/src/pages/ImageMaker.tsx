import { useState } from 'react'
import { Image as ImageIcon, Sparkles, Download, Wand2 } from 'lucide-react'
import { Badge, Button, Card, Field, GradientArt, PageHeader, Select } from '../components/ui'
import { LockedFeature, UpgradeModal } from '../components/Upgrade'
import { useApp } from '../lib/store'
import { sleep } from '../lib/mock'

type Shot = { id: string; seed: string; prompt: string; ratio: string }

const styles = ['Cinematic realism', 'Bold thumbnail', 'Anime', '3D render', 'Watercolour', 'Comic book', 'Product mockup']
const ratios = ['16:9 · YouTube thumbnail', '9:16 · Shorts cover', '1:1 · Social post', '4:5 · Instagram portrait']

export default function ImageMaker() {
  const { user, addHistory, toast } = useApp()
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState(styles[0])
  const [ratio, setRatio] = useState(ratios[0])
  const [count, setCount] = useState('4')
  const [busy, setBusy] = useState(false)
  const [shots, setShots] = useState<Shot[]>([])
  const [upgrade, setUpgrade] = useState(false)

  const locked = user?.plan === 'free'

  const generate = async () => {
    if (!prompt.trim()) { toast('Describe the image you want first.', 'warn'); return }
    setBusy(true)
    setShots([])
    await sleep(1600)
    const n = Number(count)
    const next: Shot[] = Array.from({ length: n }, (_, i) => ({
      id: `${Date.now()}-${i}`,
      seed: `${prompt}-${style}-${i}`,
      prompt,
      ratio,
    }))
    setShots(next)
    setBusy(false)
    addHistory({ type: 'image', title: prompt.slice(0, 48), status: 'ready', meta: `${n} images · ${style}` })
    toast(`${n} images generated.`, 'success')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Create"
        title="Image Maker"
        sub="Thumbnails, channel art, logos and character sheets. Prompt once, get a set that matches your channel."
        right={<Badge tone={locked ? 'amber' : 'brand'}>{locked ? 'Pro feature' : 'Unlocked'}</Badge>}
      />

      {locked ? (
        <LockedFeature
          title="Image Maker"
          desc="Generate thumbnails, channel art and character sets with consistent style. Included from Pro."
          onUpgrade={() => setUpgrade(true)}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
          <Card className="h-fit p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold"><Wand2 className="size-4 text-brand" />Prompt</h2>
            <div className="mt-4 space-y-4">
              <Field label="What should it show?">
                <textarea
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  placeholder="A lone astronaut on a black sand beach, purple sky, cinematic"
                  className="min-h-28 w-full resize-y rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm outline-none placeholder:text-subtle focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
                />
              </Field>
              <Field label="Style"><Select value={style} onChange={e => setStyle(e.target.value)}>{styles.map(s => <option key={s}>{s}</option>)}</Select></Field>
              <Field label="Aspect ratio"><Select value={ratio} onChange={e => setRatio(e.target.value)}>{ratios.map(r => <option key={r}>{r}</option>)}</Select></Field>
              <Field label="How many"><Select value={count} onChange={e => setCount(e.target.value)}>{['1', '2', '4', '6'].map(c => <option key={c}>{c}</option>)}</Select></Field>
              <Button className="w-full" loading={busy} onClick={generate} icon={<Sparkles className="size-4" />}>
                {busy ? 'Generating…' : 'Generate images'}
              </Button>
              <p className="text-xs leading-relaxed text-muted">Mocked locally — the same deterministic prompt always produces the same set, so you can compare variations.</p>
            </div>
          </Card>

          <div>
            {shots.length === 0 && !busy && (
              <Card className="flex min-h-[380px] flex-col items-center justify-center border-dashed p-10 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand"><ImageIcon className="size-5" /></div>
                <h3 className="font-semibold">Your images will appear here</h3>
                <p className="mt-1 max-w-sm text-sm text-muted">Try “thumbnail for a video about deep sea creatures” to see a full set in one pass.</p>
              </Card>
            )}

            {busy && (
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: Number(count) }).map((_, i) => <div key={i} className="shimmer aspect-video rounded-2xl bg-panel" />)}
              </div>
            )}

            {shots.length > 0 && (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted">{shots.length} variations · {style}</span>
                  <Badge tone="green">Saved to history</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {shots.map(s => (
                    <Card key={s.id} className="group overflow-hidden p-0">
                      <GradientArt seed={s.seed} ratio="aspect-video" />
                      <div className="flex items-center justify-between gap-2 p-3">
                        <p className="truncate text-xs text-muted">{s.prompt}</p>
                        <Button size="sm" variant="ghost" icon={<Download className="size-3.5" />} onClick={() => toast('PNG (2048px) download started — mocked.', 'success')} />
                      </div>
                    </Card>
                  ))}
                </div>
                <Card className="mt-3 flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="text-[0.8125rem]"><b>Need character consistency?</b> <span className="text-muted">Save a character in Settings → Characters and reuse it across scenes.</span></div>
                  <Button size="sm" variant="outline" onClick={() => setShots([])}>Start another set</Button>
                </Card>
              </>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { title: 'Thumbnails', sub: 'High-contrast, readable at 168px', seed: 'thumb' },
          { title: 'Channel art', sub: 'Safe-zone aware banners', seed: 'banner' },
          { title: 'Characters', sub: 'Consistent faces across scenes', seed: 'character' },
        ].map(x => (
          <Card key={x.title} className="overflow-hidden p-0">
            <GradientArt seed={x.seed + style} ratio="aspect-[16/7]" />
            <div className="p-3">
              <div className="text-[0.8125rem] font-semibold">{x.title}</div>
              <div className="text-xs text-muted">{x.sub}</div>
            </div>
          </Card>
        ))}
      </div>

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}
