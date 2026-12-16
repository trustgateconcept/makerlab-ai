import { useCallback, useEffect, useMemo, useState } from 'react'
import { Sparkles, Plus, Calendar, Play, Camera, CheckCircle2, Circle, Lock, RefreshCw, X, Clock } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Select, Stat, Tabs, ToggleRow, cn } from '../components/ui'
import { useApp } from '../lib/store'
import { UpgradeModal } from '../components/Upgrade'
import { ApiError, apiCancelSchedule, apiCreateSchedule, apiListSchedules, hasApiToken, type ServerSchedule } from '../lib/api'

type Platform = 'youtube' | 'instagram'
type RunStatus = ServerSchedule['status']
type LocalRun = { id: string; title: string; platform: Platform; scheduledAt: number; status: RunStatus; publishedAt?: number | null }

const fmt = (ts: number) =>
  new Date(ts).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function slotOptions(): Date[] {
  const mk = (addDays: number, hour: number) => {
    const x = new Date()
    x.setDate(x.getDate() + addDays)
    x.setHours(hour, 0, 0, 0)
    if (x.getTime() <= Date.now()) x.setDate(x.getDate() + 1)
    return x
  }
  return [mk(0, 17), mk(1, 12), mk(1, 17)]
}

function seedRuns(): LocalRun[] {
  const n = Date.now()
  return [
    { id: 'seed-1', title: 'The strangest deep sea discoveries', platform: 'youtube', scheduledAt: n + 2 * 3600e3, status: 'scheduled', createdAt: n - 86400e3 } as LocalRun,
    { id: 'seed-2', title: 'Why Rome actually fell', platform: 'youtube', scheduledAt: n + 26 * 3600e3, status: 'scheduled', createdAt: n - 86400e3 } as LocalRun,
    { id: 'seed-3', title: 'The ocean is still unexplored', platform: 'youtube', scheduledAt: n - 2 * 86400e3, status: 'published', createdAt: n - 3 * 86400e3, publishedAt: n - 2 * 86400e3 } as LocalRun,
  ]
}

const STATUS_META: Record<RunStatus, { label: string; tone: 'brand' | 'green' | 'gray' | 'amber' }> = {
  scheduled: { label: 'Scheduled', tone: 'brand' },
  publishing: { label: 'Publishing', tone: 'amber' },
  published: { label: 'Published', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
  failed: { label: 'Failed', tone: 'gray' },
}

export default function Autopilot() {
  const { user, history, toast } = useApp()
  const plan = user?.plan ?? 'free'
  const locked = plan !== 'premium' && plan !== 'ultimate'

  const [serverMode] = useState(() => hasApiToken())
  const [runs, setRuns] = useState<LocalRun[]>(() => (serverMode ? [] : seedRuns()))
  const [loaded, setLoaded] = useState(false)
  const [upgrade, setUpgrade] = useState(false)
  const [yt, setYt] = useState(false)
  const [drive, setDrive] = useState(false)
  const [autoPost, setAutoPost] = useState(true)
  const [cadence, setCadence] = useState('3 videos a week')
  const [title, setTitle] = useState('')
  const [platform, setPlatform] = useState<Platform>('youtube')
  const slots = useMemo(() => slotOptions(), [])
  const [when, setWhen] = useState(() => toLocalInput(slots[0]))
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    if (!serverMode) return
    try {
      const { schedules } = await apiListSchedules()
      setRuns(schedules.map(s => ({ id: s.id, title: s.title, platform: s.platform, scheduledAt: s.scheduledAt, status: s.status, publishedAt: s.publishedAt })))
      setLoaded(true)
    } catch {
      setLoaded(true)
    }
  }, [serverMode])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (!serverMode) return
    const t = window.setInterval(() => { void refresh() }, 8000)
    return () => window.clearInterval(t)
  }, [serverMode, refresh])

  const upcoming = useMemo(() => runs.filter(r => r.status === 'scheduled' || r.status === 'publishing').sort((a, b) => a.scheduledAt - b.scheduledAt), [runs])
  const published = useMemo(() => runs.filter(r => r.status === 'published').sort((a, b) => (b.publishedAt ?? b.scheduledAt) - (a.publishedAt ?? a.scheduledAt)), [runs])
  const cancelled = useMemo(() => runs.filter(r => r.status === 'cancelled'), [runs])
  const drafts = useMemo(() => history.filter(h => h.status === 'ready').slice(0, 5), [history])
  const nextUp = upcoming[0]

  const addRun = async () => {
    const t = title.trim()
    if (!t) { toast('Give the publish a title first.', 'warn'); return }
    const at = new Date(when).getTime()
    if (!Number.isFinite(at)) { toast('Pick a valid date and time.', 'warn'); return }
    setBusy(true)
    try {
      if (serverMode) {
        try {
          const { schedule } = await apiCreateSchedule({ title: t, platform, scheduledAt: at, payload: { queuedFrom: 'composer' } })
          setRuns(r => [{ id: schedule.id, title: schedule.title, platform: schedule.platform, scheduledAt: schedule.scheduledAt, status: schedule.status, publishedAt: schedule.publishedAt }, ...r])
          setTitle('')
          toast('Publish scheduled — Autopilot will post it at the slot.', 'success')
          return
        } catch (e) {
          if (e instanceof ApiError && e.status === 403) { setUpgrade(true); return }
          if (e instanceof ApiError) { toast(e.message, 'warn'); return }
          // Network error: fall through to the local demo queue.
        }
      }
      setRuns(r => [{ id: Math.random().toString(36).slice(2, 9), title: t, platform, scheduledAt: at, status: 'scheduled', publishedAt: null }, ...r])
      setTitle('')
      toast('Publish scheduled (local demo queue — the API server keeps the real one).', 'success')
    } finally {
      setBusy(false)
    }
  }

  const cancelRun = async (id: string) => {
    if (serverMode) {
      try { await apiCancelSchedule(id) } catch { /* local state still updates */ }
    }
    setRuns(r => r.map(x => (x.id === id ? { ...x, status: 'cancelled' as RunStatus } : x)))
    toast('Publish cancelled.', 'info')
  }

  const renderRun = (r: LocalRun) => (
    <div key={r.id} className="flex items-center gap-3 py-2.5">
      {r.status === 'published' ? <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
        : r.status === 'publishing' ? <RefreshCw className="size-4 shrink-0 animate-spin text-brand" />
          : r.status === 'scheduled' ? <Calendar className="size-4 shrink-0 text-brand" />
            : <Circle className="size-4 shrink-0 text-subtle" />}
      <div className="min-w-0 flex-1">
        <div className={cn('truncate text-[0.8125rem] font-medium', r.status === 'cancelled' && 'text-muted line-through')}>{r.title}</div>
        <div className="text-xs text-muted">
          {r.platform === 'youtube' ? 'YouTube' : 'Instagram'} · {fmt(r.scheduledAt)}
          {r.status === 'published' && r.publishedAt ? ` · posted ${fmt(r.publishedAt)}` : ''}
        </div>
      </div>
      <Badge tone={STATUS_META[r.status].tone}>{STATUS_META[r.status].label}</Badge>
      {r.status === 'scheduled' && (
        <button onClick={() => void cancelRun(r.id)} aria-label={`Cancel publish: ${r.title}`} className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700">
          <X className="size-4" />
        </button>
      )}
    </div>
  )

  const stageState = (i: number) => {
    if (!nextUp) return 'queued'
    if (nextUp.status === 'publishing') return i < 4 ? 'done' : 'active'
    return i < 2 ? 'done' : 'queued'
  }

  return (
    <div>
      <PageHeader
        eyebrow="Automate"
        title="Autopilot"
        sub="Give it a finished video and a time slot. Autopilot publishes it for you — on the server queue, at the moment the algorithm is kindest."
        right={<Badge tone={locked ? 'amber' : 'brand'}><Sparkles className="size-3" />{locked ? 'Premium feature' : 'Autopilot active'}</Badge>}
      />

      {locked ? (
        <Card className="overflow-hidden p-0">
          <div className="bg-gradient-to-br from-[#1b1533] via-[#2c1f61] to-[#6d4af5] p-8 text-white">
            <Badge className="bg-surface/15 text-white">Premium</Badge>
            <h2 className="mt-3 text-2xl font-bold">{plan === 'pro' ? 'Autopilot is a Premium feature' : 'Put your channel on autopilot'}</h2>
            <p className="mt-2 max-w-xl text-sm text-white/75">Schedule once, publish on time — every time. Titles, descriptions with disclosure, and captions from your Promotion Kit go out with each post.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="dark" className="bg-surface text-ink hover:bg-surface/90" onClick={() => setUpgrade(true)}>{plan === 'pro' ? 'Upgrade to Premium' : 'Go Premium'}</Button>
              <Button variant="ghost" className="text-white/80 hover:bg-surface/10 hover:text-white" onClick={() => toast('The 90-second tour is mocked in this build — the live queue is one upgrade away.', 'info')}>Watch the 90-second tour</Button>
            </div>
          </div>
          <div className="grid gap-3 p-6 sm:grid-cols-3">
            {[
              { t: 'Plan', d: 'Load finished drafts from your library and drop them into time slots.' },
              { t: 'Produce', d: 'Script, voice, scene images, music and captions — generated per video.' },
              { t: 'Publish', d: 'Posts to YouTube/Instagram at your chosen times, metadata included.' },
            ].map(x => (
              <div key={x.t} className="rounded-xl border border-line p-4">
                <div className="text-[0.8125rem] font-bold">{x.t}</div>
                <div className="mt-1 text-xs leading-relaxed text-muted">{x.d}</div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-3">
            <Stat label="Scheduled" value={String(upcoming.length)} hint="publishes queued" />
            <Stat label="Next up" value={nextUp ? fmt(nextUp.scheduledAt) : '—'} hint={nextUp ? (nextUp.platform === 'youtube' ? 'YouTube' : 'Instagram') : 'nothing queued'} />
            <Stat label="Published" value={String(published.length)} hint={serverMode ? 'via the server queue' : 'demo queue'} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-sm font-bold">Schedule a publish</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">The server holds the queue and posts at the slot — even with this tab closed{serverMode ? '' : ' (demo mode: local queue until you sign in against the API)'}.</p>
                <div className="mt-4 space-y-4">
                  <Field label="Video title" htmlFor="ap-title">
                    <Input id="ap-title" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && void addRun()} placeholder="e.g. I tried gut health for 30 days" />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Platform">
                      <Tabs value={platform} onChange={setPlatform} tabs={[
                        { id: 'youtube', label: 'YouTube', icon: <Play className="size-3.5" /> },
                        { id: 'instagram', label: 'Instagram', icon: <Camera className="size-3.5" /> },
                      ]} />
                    </Field>
                    <Field label="Publish at" htmlFor="ap-when" hint="Suggested slots in your timezone.">
                      <Input id="ap-when" type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} />
                    </Field>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Suggested time slots">
                    <Clock className="size-3.5 text-subtle" aria-hidden="true" />
                    {slots.map(d => (
                      <button key={d.toISOString()} onClick={() => setWhen(toLocalInput(d))} className="min-h-9 rounded-full border border-line px-2.5 text-xs font-medium text-muted hover:border-brand hover:text-brand">{fmt(d.getTime())}</button>
                    ))}
                    <button onClick={() => setWhen(toLocalInput(new Date(Date.now() + 10000)))} className="min-h-9 rounded-full border border-dashed border-field px-2.5 text-xs font-medium text-muted hover:border-brand hover:text-brand">In 10 seconds (test)</button>
                  </div>
                  <Button loading={busy} onClick={() => void addRun()} icon={<Plus className="size-4" />}>Add to queue</Button>
                </div>
              </Card>

              <Card className="p-5">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-bold">Queue</h2>
                  {serverMode && (
                    <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" />} onClick={() => void refresh()}>Refresh</Button>
                  )}
                </div>
                {serverMode && !loaded ? (
                  <p className="py-6 text-center text-sm text-muted">Loading your queue from the server…</p>
                ) : (
                  <>
                    <div className="text-xs font-bold uppercase tracking-wide text-muted">Coming up</div>
                    <div className="divide-y divide-line">
                      {upcoming.length ? upcoming.map(renderRun) : <p className="py-4 text-sm text-muted">Nothing scheduled — add a publish above.</p>}
                    </div>
                    {published.length > 0 && (
                      <>
                        <div className="mt-4 text-xs font-bold uppercase tracking-wide text-muted">Published</div>
                        <div className="divide-y divide-line">{published.map(renderRun)}</div>
                      </>
                    )}
                    {cancelled.length > 0 && (
                      <>
                        <div className="mt-4 text-xs font-bold uppercase tracking-wide text-muted">Cancelled</div>
                        <div className="divide-y divide-line">{cancelled.map(renderRun)}</div>
                      </>
                    )}
                  </>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="mb-3 text-sm font-bold">Next production</h2>
                {nextUp ? (
                  <>
                    <p className="mb-3 truncate text-xs text-muted">“{nextUp.title}” · {fmt(nextUp.scheduledAt)}</p>
                    <div className="grid gap-2 sm:grid-cols-5">
                      {['Script', 'Voice', 'Scenes', 'Captions', 'Upload'].map((s, i) => {
                        const st = stageState(i)
                        return (
                          <div key={s} className={cn('rounded-lg border p-2 text-center text-xs', st === 'done' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : st === 'active' ? 'border-brand bg-brand-soft/50 text-brand-dark' : 'border-line text-muted')}>
                            <div className="font-semibold">{s}</div>
                            <div className="text-xs">{st === 'done' ? 'done' : st === 'active' ? 'publishing' : 'queued'}</div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted">Nothing queued — schedule a publish and production stages will light up here.</p>
                )}
              </Card>
            </div>

            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="mb-1 text-sm font-bold">Draft library</h2>
                <p className="mb-3 text-xs leading-relaxed text-muted">Finished videos and products from your History. One click loads a draft into the composer.</p>
                {drafts.length === 0 ? (
                  <p className="text-xs leading-relaxed text-muted">No finished drafts yet — render a video in Video Maker or export a product first; they'll appear here ready to schedule.</p>
                ) : (
                  <div className="space-y-2">
                    {drafts.map(d => (
                      <div key={d.id} className="flex items-center gap-2 rounded-xl border border-line p-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold">{d.title}</div>
                          <div className="text-xs capitalize text-muted">{d.type} · {d.meta}</div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => { setTitle(d.title); toast('Draft loaded — pick a slot and add it to the queue.', 'success') }}>Schedule</Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="mb-3 text-sm font-bold">Connections</h2>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                    <Play className="size-5 shrink-0 text-red-600" />
                    <div className="min-w-0 flex-1"><div className="text-[0.8125rem] font-semibold">YouTube channel</div><div className="text-xs text-muted">{yt ? 'Connected · Victor Creates' : 'Not connected'}</div></div>
                    <Button size="sm" variant={yt ? 'outline' : 'primary'} onClick={() => { setYt(y => !y); toast(yt ? 'YouTube disconnected.' : 'YouTube connected — publishing is simulated in this build.', 'success') }}>{yt ? 'Disconnect' : 'Connect'}</Button>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                    <div className="flex size-5 shrink-0 items-center justify-center rounded bg-amber-100 text-xs font-bold text-amber-700">D</div>
                    <div className="min-w-0 flex-1"><div className="text-[0.8125rem] font-semibold">Google Drive</div><div className="text-xs text-muted">{drive ? 'Connected · renders folder' : 'Not connected'}</div></div>
                    <Button size="sm" variant={drive ? 'outline' : 'primary'} onClick={() => { setDrive(d => !d); toast(drive ? 'Drive disconnected.' : 'Drive connected — mocked.', 'success') }}>{drive ? 'Disconnect' : 'Connect'}</Button>
                  </div>
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="mb-3 text-sm font-bold">Schedule defaults</h2>
                <div className="space-y-3">
                  <Field label="Cadence"><Select value={cadence} onChange={e => setCadence(e.target.value)}>{['1 video a week', '2 videos a week', '3 videos a week', 'Daily'].map(c => <option key={c}>{c}</option>)}</Select></Field>
                  <ToggleRow label="Auto-publish when ready" value={autoPost} onChange={setAutoPost} />
                  <div className="rounded-lg bg-panel p-3 text-xs leading-relaxed text-muted"><Lock className="mb-1 inline size-3" /> Per-video times are set in the composer; cadence orders draft suggestions.</div>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}
