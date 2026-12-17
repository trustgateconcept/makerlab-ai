import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Check, Clock, Download, Film, Lock, Play, Sparkles,
  Volume2, Captions, RotateCcw, Copy, Megaphone,
} from 'lucide-react'
import { Badge, Button, Card, Field, GradientArt, Input, Progress, Select, Textarea, cn } from '../components/ui'
import { UpgradeModal } from '../components/Upgrade'
import { useApp } from '../lib/store'
import { ApiError, apiCreateProject, apiCreateVideoJob, apiGetJob, hasApiToken } from '../lib/api'
import { makeScript, sleep, type Script } from '../lib/mock'
import { offerAnglesFor, promotionKit } from '../lib/affiliate'
import { videoFormats, voices } from '../lib/data'

const steps = ['Format', 'Topic', 'Angle', 'Voice', 'Script', 'Visuals', 'Captions', 'Render', 'Preview']
const tones = ['Documentary', 'Storytelling', 'Explainer', 'Motivational', 'Mystery']

export default function VideoWizard() {
  const { user, usage, spend, addHistory, toast, config, syncMe } = useApp()
  const nav = useNavigate()
  const [params] = useSearchParams()

  const [step, setStep] = useState(1)
  const [formatId, setFormatId] = useState(params.get('format') || 'long')
  const [topic, setTopic] = useState(params.get('topic') || '')
  const [hook, setHook] = useState(params.get('hook') || '')
  const [tone, setTone] = useState('Documentary')
  const [audience, setAudience] = useState('Curious 25-44 year olds')
  const [voice, setVoice] = useState('atlas')
  const [script, setScript] = useState<Script | null>(null)
  const [generating, setGenerating] = useState(false)
  const [style, setStyle] = useState('Cinematic realism')
  const [captionStyle, setCaptionStyle] = useState('Bold word-by-word')
  const [music, setMusic] = useState('Ambient tension')
  const [progress, setProgress] = useState(0)
  const [, setRendering] = useState(false)
  const [done, setDone] = useState(false)
  const [upgrade, setUpgrade] = useState(false)
  const timer = useRef<number | null>(null)

  const format = videoFormats.find(f => f.id === formatId)!
  const locked = !format.free && user?.plan === 'free'

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current) }, [])

  const generateScript = async () => {
    if (!topic.trim()) { toast('Add a topic first.', 'warn'); return }
    setGenerating(true)
    await sleep(1400)
    const s = makeScript(topic, format, tone)
    setScript(hook ? { ...s, title: hook, hook } : s)
    setGenerating(false)
    setStep(5)
  }

  // Server path first (authoritative credits + job), local mock as fallback.
  const render = async () => {
    if (hasApiToken()) {
      try {
        let projectId: string | undefined
        try {
          const p = await apiCreateProject('video', script?.title || topic, { topic, format: formatId, style, captionStyle, voice })
          projectId = p.id
        } catch { /* project record is nice-to-have; the job still runs */ }
        const { job } = await apiCreateVideoJob({
          topic, format: formatId, style, captionStyle, voice,
          music, scriptTitle: script?.title, projectId,
          promotion: { offerCategory: offerAnglesFor(topic)[0].category, hook: hook || undefined },
        })
        setRendering(true); setProgress(job.progress)
        timer.current = window.setInterval(async () => {
          try {
            const { job: j } = await apiGetJob(job.id)
            setProgress(j.progress)
            if (j.status === 'done') {
              if (timer.current) window.clearInterval(timer.current)
              setRendering(false); setDone(true)
              void syncMe()
            } else if (j.status === 'failed' || j.status === 'error') {
              if (timer.current) window.clearInterval(timer.current)
              setRendering(false)
              toast('Render failed on the server — your credit was refunded.', 'warn')
              void syncMe()
            }
          } catch { /* transient poll failure: keep waiting */ }
        }, 600)
        return
      } catch (e) {
        if (e instanceof ApiError && (e.status === 402 || e.code === 'insufficient_credits')) {
          setUpgrade(true)
          return
        }
        if (e instanceof ApiError) {
          toast(`Server rejected the render: ${e.message}`, 'warn')
          setUpgrade(true)
          return
        }
        // Network error -> fall through to local demo render.
      }
    }
    if (spend('videosLeft')) {
      setRendering(true); setProgress(0)
      timer.current = window.setInterval(() => {
        setProgress(p => {
          if (p >= 100) { if (timer.current) window.clearInterval(timer.current); setRendering(false); setDone(true); return 100 }
          return p + 4 + Math.random() * 6
        })
      }, 220)
    } else {
      setUpgrade(true)
    }
  }

  useEffect(() => {
    if (done && script) {
      addHistory({ type: 'video', title: script.title, status: 'ready', meta: `${format.name} · ${format.id === 'short' ? '0:52' : `${Math.floor(script.minutes)}:${String(Math.round((script.minutes % 1) * 60)).padStart(2, '0')}`}` })
      toast('Video rendered and saved to history.', 'success')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])

  const canNext = useMemo(() => {
    if (step === 2) return topic.trim().length > 2
    if (step === 5) return !!script
    return true
  }, [step, topic, script])

  const next = () => {
    if (step === 1 && locked) { setUpgrade(true); return }
    if (step === 4) { generateScript(); return }
    if (step === 7) { setStep(8); render(); return }
    setStep(s => Math.min(9, s + 1))
  }

  const copyText = (label: string, text: string) => {
    navigator.clipboard.writeText(text)
      .then(() => toast(`${label} copied — paste it into YouTube Studio.`, 'success'))
      .catch(() => toast('Copy blocked by the browser.', 'warn'))
  }

  const promo = promotionKit(topic, script?.title ?? topic)

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button onClick={() => nav('/dashboard')} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Back to Tools</button>
        <div className="flex items-center gap-2">
          {user?.plan === 'free' && <Badge tone="brand">{usage.videosLeft} free videos left</Badge>}
          <Badge>{format.name}</Badge>
        </div>
      </div>

      <div className="mb-7 overflow-x-auto">
        <div className="flex min-w-[720px] items-center">
          {steps.map((s, i) => {
            const n = i + 1
            const active = n === step
            const complete = n < step
            return (
              <div key={s} className="flex flex-1 items-center last:flex-none">
                <button onClick={() => n < step && setStep(n)} className="flex items-center gap-1.5">
                  <span className={cn('flex size-6 items-center justify-center rounded-full text-xs font-bold',
                    complete ? 'bg-brand text-white' : active ? 'bg-brand text-white ring-4 ring-brand/15' : 'bg-panel text-muted')}>
                    {complete ? <Check className="size-3.5" /> : n}
                  </span>
                  <span className={cn('text-xs font-medium', active ? 'text-ink' : 'text-muted')}>{s}</span>
                </button>
                {i < steps.length - 1 && <div className={cn('mx-2 h-px flex-1', n < step ? 'bg-brand/40' : 'bg-line')} />}
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Card className="p-5 md:p-7">
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold">Choose your video format</h2>
              <p className="mt-1 text-sm text-muted">Pick the shape you want. Everything else works the same either way.</p>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {videoFormats.map(f => (
                  <button key={f.id} onClick={() => setFormatId(f.id)}
                    className={cn('relative rounded-xl border p-3.5 text-left transition', formatId === f.id ? 'border-brand bg-brand-soft/50 ring-1 ring-brand' : 'border-line hover:border-field')}>
                    <div className="flex items-center justify-between">
                      <span className="text-[0.8125rem] font-semibold">{f.name}</span>
                      {f.free ? (formatId === f.id ? <Badge tone="brand">Selected</Badge> : null) : <Badge tone="amber"><Lock className="size-2.5" />{f.badge}</Badge>}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-muted">{f.ratio}</div>
                    <p className="mt-1.5 text-xs leading-snug text-muted">{f.blurb}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold">What is the video about?</h2>
              <p className="mt-1 text-sm text-muted">One clear topic beats a broad one. You can refine it in the next step.</p>
              <div className="mt-5 space-y-4">
                <Field label="Topic or working title" hint="Examples: “The lost city of Heracleion”, “5 habits that destroy focus”, “Why volcanoes cool the planet”">
                  <Input autoFocus value={topic} onChange={e => setTopic(e.target.value)} placeholder="Type a topic…" />
                </Field>
                {hook && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-brand/30 bg-brand-soft/40 p-3">
                    <Megaphone className="size-4 shrink-0 text-brand" />
                    <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted">Hook from Trend Finder: <b className="text-ink">“{hook}”</b> — it becomes your video title.</p>
                    <Button size="sm" variant="ghost" onClick={() => setHook('')}>Clear</Button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {['The lost city of Heracleion', '5 habits that destroy focus', 'Why volcanoes cool the planet'].map(t => (
                    <button key={t} onClick={() => setTopic(t)} className="rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:border-brand hover:text-brand">{t}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold">Set the angle</h2>
              <p className="mt-1 text-sm text-muted">This shapes the hook, pacing and word choice.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Tone">
                  <Select value={tone} onChange={e => setTone(e.target.value)}>{tones.map(t => <option key={t}>{t}</option>)}</Select>
                </Field>
                <Field label="Audience">
                  <Input value={audience} onChange={e => setAudience(e.target.value)} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Extra instructions (optional)">
                    <Textarea placeholder="e.g. mention three real studies, avoid jargon, end on a question" />
                  </Field>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="text-xl font-bold">Pick a voice</h2>
              <p className="mt-1 text-sm text-muted">Twelve voices ship with the clone; six are shown here.</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {voices.map(v => (
                  <button key={v.id} onClick={() => setVoice(v.id)}
                    className={cn('flex items-center gap-3 rounded-xl border p-3 text-left', voice === v.id ? 'border-brand bg-brand-soft/40' : 'border-line hover:border-field')}>
                    <span className={cn('flex size-9 items-center justify-center rounded-full', voice === v.id ? 'bg-brand text-white' : 'bg-panel text-brand')}><Volume2 className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.8125rem] font-semibold">{v.name}</span>
                      <span className="block text-xs text-muted">{v.tone}</span>
                    </span>
                    {voice === v.id && <Check className="size-4 text-brand" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold">{script?.title ?? 'Script'}</h2>
                  <p className="mt-1 text-sm text-muted">{script?.words} words · approx. {script?.minutes} min · {script?.scenes.length} scenes</p>
                </div>
                <Button variant="outline" size="sm" icon={<RotateCcw className="size-3.5" />} loading={generating} onClick={generateScript}>Regenerate</Button>
              </div>
              {generating || !script ? (
                <div className="mt-6 space-y-3">
                  {[1, 2, 3, 4].map(i => <div key={i} className="shimmer h-16 rounded-xl bg-panel" />)}
                </div>
              ) : (
                <div className="mt-5 space-y-2.5">
                  {script.scenes.map(s => (
                    <div key={s.n} className="rounded-xl border border-line p-3">
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold text-muted">
                        <span>Scene {s.n}</span><span>{s.seconds}s</span>
                      </div>
                      <p className="text-[0.8125rem] leading-relaxed">{s.narration}</p>
                      <p className="mt-1 text-xs italic text-subtle">Visual: {s.visual}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 6 && (
            <div>
              <h2 className="text-xl font-bold">Choose the visual style</h2>
              <p className="mt-1 text-sm text-muted">Applied to every AI-generated scene image.</p>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {['Cinematic realism', 'Dark documentary', 'Warm illustration', 'Retro film', 'Hyperreal macro', 'Minimal 3D'].map(s => (
                  <button key={s} onClick={() => setStyle(s)} className={cn('rounded-xl border p-3 text-left text-[0.8125rem] font-medium', style === s ? 'border-brand bg-brand-soft/40' : 'border-line hover:border-field')}>
                    <GradientArt seed={s} ratio="aspect-[16/7]" className="mb-2" />
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div>
              <h2 className="text-xl font-bold">Captions and music</h2>
              <p className="mt-1 text-sm text-muted">You can change both after the first render.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Caption style">
                  <Select value={captionStyle} onChange={e => setCaptionStyle(e.target.value)}>
                    {['Bold word-by-word', 'Clean sentence', 'Karaoke highlight', 'None'].map(x => <option key={x}>{x}</option>)}
                  </Select>
                </Field>
                <Field label="Music bed">
                  <Select value={music} onChange={e => setMusic(e.target.value)}>
                    {['Ambient tension', 'Warm piano', 'Cinematic drums', 'No music'].map(x => <option key={x}>{x}</option>)}
                  </Select>
                </Field>
                <div className="sm:col-span-2 rounded-xl border border-line bg-panel p-3 text-xs text-muted">
                  <Captions className="mb-1 size-4 text-brand" /> Captions are burned in and also exported as an .srt file.
                </div>
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="py-4 text-center">
              <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Film className="size-6" /></div>
              <h2 className="text-xl font-bold">{done ? 'Render complete' : 'Rendering your video'}</h2>
              <p className="mt-1 text-sm text-muted">{done ? 'Your video is ready to preview and download.' : 'Generating scene images, synthesising narration and assembling the timeline.'}</p>
              <div className="mx-auto mt-6 max-w-md"><Progress value={progress} /></div>
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
                {['Script', 'Voiceover', 'Scene images', 'Motion effects', 'Captions', 'Final encode'].map((x, i) => (
                  <Badge key={x} tone={progress > (i + 1) * 14 ? 'green' : 'gray'}>{x}</Badge>
                ))}
              </div>
            </div>
          )}

          {step === 9 && (
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{script?.title}</h2>
                  <p className="mt-1 text-sm text-muted">{format.name} · {style} · {captionsLabel(captionStyle)}</p>
                </div>
                <Badge tone="green"><Check className="size-3" />Ready</Badge>
              </div>
              <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-black">
                <div className="relative aspect-video">
                  <GradientArt seed={topic + style} ratio="h-full w-full" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <button className="flex size-14 items-center justify-center rounded-full bg-surface/90 text-ink shadow-xl hover:scale-105"><Play className="ml-0.5 size-6" /></button>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 text-center text-[0.8125rem] font-bold text-white drop-shadow">{script?.scenes[0].narration.slice(0, 70)}…</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button icon={<Download className="size-4" />} onClick={() => toast('MP4 (1080p) download started — mocked locally.', 'success')}>Download MP4</Button>
                <Button variant="outline" onClick={() => toast('.srt captions exported.', 'success')}>Captions (.srt)</Button>
                <Button variant="ghost" onClick={() => { setStep(2); setDone(false); setProgress(0) }}>Make another</Button>
              </div>
              <div className="mt-6 border-t border-line pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Megaphone className="size-4 text-brand" />
                  <h3 className="text-sm font-bold">Promotion kit — ready to paste</h3>
                  <Badge tone="brand">{promo.offer.category}</Badge>
                  <Badge tone="green">{promo.offer.payout}</Badge>
                </div>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
                  Built for this video's offer. Paste into YouTube Studio and replace [YOUR AFFILIATE LINK] with your tracking link — the disclosure line is required wherever links earn commission.
                </p>
                <div className="mt-4 space-y-4">
                  <PromoBox title="Title options (pick one)" text={promo.titles.join('\n')} onCopy={copyText} />
                  <PromoBox title="Description (with disclosure)" text={promo.description} onCopy={copyText} />
                  <PromoBox title="Pinned comment" text={promo.pinnedComment} onCopy={copyText} />
                  <PromoBox title="Tags" text={promo.tags.join(', ')} onCopy={copyText} />
                </div>
              </div>
            </div>
          )}

          {step < 8 && (
            <div className="mt-7 flex items-center justify-between border-t border-line pt-4">
              <Button variant="ghost" disabled={step === 1} onClick={() => setStep(s => Math.max(1, s - 1))} icon={<ArrowLeft className="size-4" />}>Back</Button>
              <div className="flex items-center gap-2">
                {step === 5 && <span className="text-xs text-muted">Scenes are editable in the full version</span>}
                <Button onClick={next} disabled={!canNext} loading={generating}>{step === 7 ? 'Render video' : step === 4 ? 'Write my script' : 'Next'}<ArrowRight className="size-4" /></Button>
              </div>
            </div>
          )}
          {step === 8 && done && (
            <div className="mt-6 text-center"><Button onClick={() => setStep(9)}>Preview video <ArrowRight className="size-4" /></Button></div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-[0.8125rem] font-bold uppercase tracking-wide text-muted">Project summary</h3>
            <div className="mt-3 space-y-2 text-[0.8125rem]">
              <Row label="Format" value={format.name} />
              <Row label="Topic" value={topic || '—'} />
              {hook && <Row label="Hook (Trend Finder)" value={hook} />}
              <Row label="Tone" value={tone} />
              <Row label="Voice" value={voices.find(v => v.id === voice)?.name ?? '—'} />
              <Row label="Style" value={style} />
              <Row label="Captions" value={captionStyle} />
              <Row label="Est. length" value={format.id === 'short' ? '0:52' : script ? `${Math.floor(script.minutes)} min` : '5–7 min'} />
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2 text-[0.8125rem] font-bold"><Clock className="size-4 text-brand" />What happens next</div>
            <ul className="mt-2 space-y-1.5 text-xs text-muted">
              <li>• Script generation takes ~2 seconds (mocked)</li>
              <li>• Render takes ~5 seconds (mocked)</li>
              <li>• Output is a watermarked preview on Free</li>
            </ul>
          </Card>
          {user?.plan === 'free' && (
            <Card className="bg-gradient-to-br from-brand-soft to-white p-5">
              <div className="flex items-center gap-2 text-[0.8125rem] font-bold"><Sparkles className="size-4 text-brand" />Free plan</div>
              <p className="mt-1 text-xs text-muted">You have {usage.videosLeft} of {config.limits.videos} free videos left. Pro adds 80 minutes a month, HD and no watermark.</p>
              <Button size="sm" className="mt-3" onClick={() => setUpgrade(true)}>See plans</Button>
            </Card>
          )}
        </div>
      </div>

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-3"><span className="text-muted">{label}</span><span className="max-w-[65%] truncate text-right font-medium">{value}</span></div>
}

function PromoBox({ title, text, onCopy }: { title: string; text: string; onCopy: (label: string, text: string) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold">{title}</span>
        <Button size="sm" variant="ghost" icon={<Copy className="size-3.5" />} onClick={() => onCopy(title, text)}>Copy</Button>
      </div>
      <div className="mt-1.5 whitespace-pre-wrap rounded-xl bg-panel p-3 text-xs leading-relaxed text-muted">{text}</div>
    </div>
  )
}

function captionsLabel(c: string) {
  return c === 'None' ? 'No captions' : c
}
