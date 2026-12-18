import { useState } from 'react'
import { BookOpen, Download, FileText, ArrowRight, ArrowLeft, Sparkles, Lock, Plus } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Progress, Select, Textarea, cn } from '../components/ui'
import { UpgradeModal } from '../components/Upgrade'
import { useApp } from '../lib/store'
import { makeProductOutline, sleep } from '../lib/mock'
import { ApiError, apiCreateProductJob, apiGetJob, hasApiToken } from '../lib/api'
import { buildPdf } from '../lib/pdf'
import { buildEpub } from '../lib/epub'

const kinds = ['Ebook', 'Planner', 'Spreadsheet', 'Journal', 'Workbook'] as const
type Kind = typeof kinds[number]

export default function ProductMaker() {
  const { user, usage, spend, syncMe, addHistory, toast } = useApp()
  const [kind, setKind] = useState<Kind>('Ebook')
  const [idea, setIdea] = useState('')
  const [audience, setAudience] = useState('Beginners who want a simple system')
  const [length, setLength] = useState('7 chapters')
  const [busy, setBusy] = useState(false)
  const [outline, setOutline] = useState<ReturnType<typeof makeProductOutline> | null>(null)
  const [activeChapter, setActiveChapter] = useState(1)
  const [upgrade, setUpgrade] = useState(false)
  const [exporting, setExporting] = useState<null | 'pdf' | 'epub'>(null)
  const [exportProgress, setExportProgress] = useState(0)

  const locked = user?.plan === 'free'

  const generate = async () => {
    if (!idea.trim()) { toast('Describe the product idea first.', 'warn'); return }
    setBusy(true)
    await sleep(1500)
    const o = makeProductOutline(kind, idea)
    setOutline(o)
    setBusy(false)
    addHistory({ type: kind.toLowerCase() as 'ebook', title: o.title, status: 'ready', meta: `${o.chapters.length} chapters · PDF` })
    toast(`${kind} outline ready — ${o.chapters.length} chapters.`, 'success')
  }

  const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'product'

  // Export is the paywall (Hero 3): server-metered product job first, real
  // PDF/ePub file generated client-side once the job completes. Free plan
  // (0 product credits) hits the upgrade dialog here — at the moment of value.
  const exportFile = async (format: 'pdf' | 'epub') => {
    if (!outline || exporting) return
    const sections = outline.chapters.map(c => ({ heading: c.title, body: c.summary }))
    const download = () => {
      const blob = format === 'pdf'
        ? buildPdf(outline.title, kind, outline.subtitle, sections)
        : buildEpub(outline.title, kind, outline.subtitle, sections)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${slug(outline.title)}.${format}`
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 4000)
      toast(`${format.toUpperCase()} exported — check your downloads.`, 'success')
    }
    setExporting(format)
    setExportProgress(5)
    try {
      if (hasApiToken()) {
        try {
          const { job } = await apiCreateProductJob({ title: outline.title, kind, format, chapters: outline.chapters.length, idea })
          for (let i = 0; i < 40; i++) {
            await sleep(700)
            const { job: j } = await apiGetJob(job.id)
            setExportProgress(j.progress)
            if (j.status === 'done') { download(); void syncMe(); return }
            if (j.status === 'failed' || j.status === 'error') {
              toast('Export failed on the server — your credit was refunded.', 'warn')
              void syncMe()
              return
            }
          }
          toast('Export is taking longer than usual — it will appear in History.', 'warn')
          return
        } catch (e) {
          if (e instanceof ApiError && e.status === 402) { setUpgrade(true); return }
          if (e instanceof ApiError) { toast(e.message, 'warn'); return }
          // Network error: fall through to local mode.
        }
      }
      if (user?.plan === 'free') { setUpgrade(true); return }
      if (!spend('productsLeft')) { setUpgrade(true); return }
      download()
    } finally {
      setExporting(null)
      setExportProgress(0)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Create"
        title="ProductBuilder"
        sub="Turn one idea into a finished ebook, planner, spreadsheet, journal or workbook — outline, chapters and export."
        right={<Badge tone={locked ? 'amber' : 'brand'}>{locked ? `Export is Pro · ${usage.productsLeft} credits` : `${kind} draft`}</Badge>}
        />

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
          <Card className="h-fit p-5">
            <h2 className="text-sm font-bold">What are you making?</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {kinds.map(k => (
                <button key={k} onClick={() => setKind(k)}
                  className={cn('rounded-xl border px-3 py-2 text-left text-xs font-medium', kind === k ? 'border-brand bg-brand-soft/50' : 'border-line hover:border-field')}>
                  {k}
                </button>
              ))}
            </div>
            <div className="mt-4 space-y-4">
              <Field label="Product idea" hint="Describe the outcome, not the format.">
                <Textarea value={idea} onChange={e => setIdea(e.target.value)} placeholder="A 30-day reset for people who can't focus at work" />
              </Field>
              <Field label="Audience"><Input value={audience} onChange={e => setAudience(e.target.value)} /></Field>
              <Field label="Length"><Select value={length} onChange={e => setLength(e.target.value)}>{['5 chapters', '7 chapters', '10 chapters', '12 chapters'].map(l => <option key={l}>{l}</option>)}</Select></Field>
              <Button className="w-full" loading={busy} onClick={generate} icon={<Sparkles className="size-4" />}>{busy ? 'Writing outline…' : 'Generate outline'}</Button>
              <div className="rounded-xl bg-panel p-3 text-xs leading-relaxed text-muted">
                <Lock className="mb-1 size-3.5 text-brand" /> Outlines are free to generate. PDF/ePub export uses 1 product credit (Pro+) — the paywall lives at export, so you only upgrade when you're ready to ship the file.
              </div>
            </div>
          </Card>

          <div>
            {!outline && !busy && (
              <Card className="flex min-h-[420px] flex-col items-center justify-center border-dashed p-10 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand"><BookOpen className="size-5" /></div>
                <h3 className="font-semibold">Your {kind.toLowerCase()} appears here</h3>
                <p className="mt-1 max-w-sm text-sm text-muted">Add an idea and generate — you'll get chapters, page counts and an editor to refine each one.</p>
              </Card>
            )}

            {busy && (
              <Card className="p-6">
                <div className="mb-4 h-6 w-2/3 animate-pulse rounded bg-panel" />
                {[1, 2, 3, 4, 5].map(i => <div key={i} className="shimmer mb-2 h-12 rounded-xl bg-panel" />)}
              </Card>
            )}

            {outline && !busy && (
              <div className="grid gap-4 xl:grid-cols-[240px_1fr]">
                <Card className="h-fit p-3">
                  <div className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-muted">Contents</div>
                  {outline.chapters.map(c => (
                    <button key={c.n} onClick={() => setActiveChapter(c.n)}
                      className={cn('mb-0.5 block w-full rounded-lg px-2 py-2 text-left text-xs', activeChapter === c.n ? 'bg-brand-soft font-semibold text-brand-dark' : 'text-muted hover:bg-panel hover:text-ink')}>
                      <span className="mr-1.5 text-xs">{c.n}.</span>{c.title}
                    </button>
                  ))}
                  <button className="mt-1 flex w-full items-center gap-1 rounded-lg px-2 py-2 text-xs text-muted hover:bg-panel"><Plus className="size-3" />Add chapter</button>
                </Card>

                <Card className="p-5 md:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Badge tone="brand">{kind}</Badge>
                      <h2 className="mt-2 text-2xl font-bold">{outline.title}</h2>
                      <p className="mt-1 text-sm text-muted">{outline.subtitle}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" icon={<FileText className="size-3.5" />} loading={exporting === 'epub'} disabled={!!exporting} onClick={() => void exportFile('epub')}>ePub</Button>
                      <Button size="sm" icon={<Download className="size-3.5" />} loading={exporting === 'pdf'} disabled={!!exporting} onClick={() => void exportFile('pdf')}>Export PDF</Button>
                    </div>
                  </div>
                  {exporting && (
                    <div className="mt-3 max-w-sm"><Progress value={exportProgress} label={`Formatting ${exporting.toUpperCase()} on the server…`} /></div>
                  )}

                  <div className="mt-5 rounded-2xl border border-line bg-panel p-5">
                    {(() => {
                      const c = outline.chapters.find(x => x.n === activeChapter)!
                      return (
                        <>
                          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Chapter {c.n} · {c.pages} pages</div>
                          <h3 className="mt-1 text-lg font-bold">{c.title}</h3>
                          <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">{c.summary}</p>
                          <div className="mt-4 space-y-2">
                            {['Opening promise', 'Core walkthrough', 'Worked example', 'Checklist to apply it'].map((s, i) => (
                              <div key={s} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs">
                                <span className="flex size-5 items-center justify-center rounded-md bg-brand-soft text-xs font-bold text-brand">{i + 1}</span>{s}
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => setActiveChapter(Math.max(1, activeChapter - 1))} icon={<ArrowLeft className="size-3.5" />}>Previous</Button>
                            <Button size="sm" variant="outline" onClick={() => setActiveChapter(Math.min(outline.chapters.length, activeChapter + 1))}>Next<ArrowRight className="size-3.5" /></Button>
                          </div>
                        </>
                      )
                    })()}
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-line p-2"><div className="text-lg font-bold">{outline.chapters.length}</div><div className="text-xs text-muted">Chapters</div></div>
                    <div className="rounded-xl border border-line p-2"><div className="text-lg font-bold">{outline.chapters.reduce((a, c) => a + c.pages, 0)}</div><div className="text-xs text-muted">Pages</div></div>
                    <div className="rounded-xl border border-line p-2"><div className="text-lg font-bold">$27</div><div className="text-xs text-muted">Suggested price</div></div>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </div>

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}
