import { useState } from 'react'
import { Sparkles, Plus, Trash2, Calendar, Play, Pause, CheckCircle2, Circle, Lock } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Select, ToggleRow, cn } from '../components/ui'
import { useApp } from '../lib/store'
import { UpgradeModal } from '../components/Upgrade'

type Run = { id: string; topic: string; when: string; status: 'scheduled' | 'posted' | 'draft' }

export default function Autopilot() {
  const { user, toast } = useApp()
  const [upgrade, setUpgrade] = useState(false)
  const [yt, setYt] = useState(false)
  const [drive, setDrive] = useState(false)
  const [autoPost, setAutoPost] = useState(true)
  const [cadence, setCadence] = useState('3 videos a week')
  const [topic, setTopic] = useState('')
  const [runs, setRuns] = useState<Run[]>([
    { id: 'r1', topic: 'The strangest deep sea discoveries', when: 'Mon 09:00', status: 'scheduled' },
    { id: 'r2', topic: 'Why Rome actually fell', when: 'Wed 09:00', status: 'scheduled' },
    { id: 'r3', topic: '5 habits that destroy focus', when: 'Fri 09:00', status: 'scheduled' },
    { id: 'r4', topic: 'The ocean is still unexplored', when: 'Last Fri 09:00', status: 'posted' },
  ])
  const [paused, setPaused] = useState(false)
  const locked = user?.plan === 'free'

  const add = () => {
    if (!topic.trim()) return
    setRuns(r => [{ id: Math.random().toString(36).slice(2, 7), topic, when: 'Next slot', status: 'draft' }, ...r])
    setTopic('')
    toast('Topic added to the Autopilot queue.', 'success')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Automate"
        title="Autopilot"
        sub="Give it topics and a schedule. It writes the script, builds the scenes, records the voice, adds captions and posts to YouTube."
        right={<Badge tone={locked ? 'amber' : 'brand'}><Sparkles className="size-3" />{locked ? 'Premium feature' : paused ? 'Paused' : 'Running'}</Badge>}
      />

      {locked ? (
        <Card className="overflow-hidden p-0">
          <div className="bg-gradient-to-br from-[#1b1533] via-[#2c1f61] to-[#6d4af5] p-8 text-white">
            <Badge className="bg-surface/15 text-white">Premium</Badge>
            <h2 className="mt-3 text-2xl font-bold">Put your channel on autopilot</h2>
            <p className="mt-2 max-w-xl text-sm text-white/75">Connect YouTube once, add topics, and Autopilot publishes on a schedule — titles, thumbnails, descriptions and captions included.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="dark" className="bg-surface text-ink hover:bg-surface/90" onClick={() => setUpgrade(true)}>Go Premium</Button>
              <Button variant="ghost" className="text-white/80 hover:bg-surface/10 hover:text-white">Watch the 90-second tour</Button>
            </div>
          </div>
          <div className="grid gap-3 p-6 sm:grid-cols-3">
            {[
              { t: 'Plan', d: 'Add 30 topics in one sitting. Autopilot orders them by search demand.' },
              { t: 'Produce', d: 'Script, voice, scene images, music and captions — generated per video.' },
              { t: 'Publish', d: 'Uploads to YouTube at your chosen times, with thumbnails and metadata.' },
            ].map(x => (
              <div key={x.t} className="rounded-xl border border-line p-4">
                <div className="text-[0.8125rem] font-bold">{x.t}</div>
                <div className="mt-1 text-xs leading-relaxed text-muted">{x.d}</div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold">Queue</h2>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPaused(p => !p)} icon={paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}>{paused ? 'Resume' : 'Pause'}</Button>
                </div>
              </div>
              <div className="flex gap-2">
                <Input value={topic} onChange={e => setTopic(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Add a video topic…" />
                <Button onClick={add} icon={<Plus className="size-4" />}>Add</Button>
              </div>
              <div className="mt-4 divide-y divide-line">
                {runs.map(r => (
                  <div key={r.id} className="flex items-center gap-3 py-2.5">
                    {r.status === 'posted' ? <CheckCircle2 className="size-4 shrink-0 text-emerald-700" /> : r.status === 'scheduled' ? <Calendar className="size-4 shrink-0 text-brand" /> : <Circle className="size-4 shrink-0 text-subtle" />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[0.8125rem] font-medium">{r.topic}</div>
                      <div className="text-xs text-muted">{r.when}</div>
                    </div>
                    <Badge tone={r.status === 'posted' ? 'green' : r.status === 'scheduled' ? 'brand' : 'gray'}>{r.status}</Badge>
                    <button onClick={() => setRuns(x => x.filter(y => y.id !== r.id))} className="rounded p-1 text-muted hover:bg-red-50 hover:text-red-600"><Trash2 className="size-3.5" /></button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 text-sm font-bold">Next production</h2>
              <div className="grid gap-2 sm:grid-cols-5">
                {['Script', 'Voice', 'Scenes', 'Captions', 'Upload'].map((s, i) => (
                  <div key={s} className={cn('rounded-lg border p-2 text-center text-xs', i < 2 ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-line text-muted')}>
                    <div className="font-semibold">{s}</div>
                    <div className="text-xs">{i < 2 ? 'done' : 'queued'}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="p-5">
              <h2 className="mb-3 text-sm font-bold">Connections</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                  <Play className="size-5 text-red-600" />
                  <div className="min-w-0 flex-1"><div className="text-[0.8125rem] font-semibold">YouTube channel</div><div className="text-xs text-muted">{yt ? 'Connected · Victor Creates' : 'Not connected'}</div></div>
                  <Button size="sm" variant={yt ? 'outline' : 'primary'} onClick={() => { setYt(y => !y); toast(yt ? 'YouTube disconnected.' : 'YouTube connected — mocked.', 'success') }}>{yt ? 'Disconnect' : 'Connect'}</Button>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                  <div className="flex size-5 items-center justify-center rounded bg-amber-100 text-xs font-bold text-amber-700">D</div>
                  <div className="min-w-0 flex-1"><div className="text-[0.8125rem] font-semibold">Google Drive</div><div className="text-xs text-muted">{drive ? 'Connected · renders folder' : 'Not connected'}</div></div>
                  <Button size="sm" variant={drive ? 'outline' : 'primary'} onClick={() => { setDrive(d => !d); toast(drive ? 'Drive disconnected.' : 'Drive connected — mocked.', 'success') }}>{drive ? 'Disconnect' : 'Connect'}</Button>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 text-sm font-bold">Schedule</h2>
              <div className="space-y-3">
                <Field label="Cadence"><Select value={cadence} onChange={e => setCadence(e.target.value)}>{['1 video a week', '2 videos a week', '3 videos a week', 'Daily'].map(c => <option key={c}>{c}</option>)}</Select></Field>
                <ToggleRow label="Auto-publish when ready" value={autoPost} onChange={setAutoPost} />
                <div className="rounded-lg bg-panel p-3 text-xs text-muted"><Lock className="mb-1 inline size-3" />Time zone and per-day slots are configured on Premium.</div>
              </div>
            </Card>
          </div>
        </div>
      )}

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}
