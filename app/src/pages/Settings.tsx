import { useState } from 'react'
import { User, Bell, CreditCard, Users, Gauge, Sparkles, KeyRound, Palette, Plus, Trash2, Copy, HardDrive, Check, Eye, Type, Sun, Moon } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Progress, Select, ToggleRow, cn } from '../components/ui'
import { useApp } from '../lib/store'
import { ApiError, apiChangePassword, hasApiToken } from '../lib/api'
import { useNavigate } from 'react-router-dom'

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'appearance', label: 'Appearance', icon: Eye },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'topups', label: 'Top-ups', icon: CreditCard },
  { id: 'characters', label: 'Characters', icon: Users },
  { id: 'presets', label: 'Presets', icon: Palette },
  { id: 'usage', label: 'Usage', icon: Gauge },
  { id: 'plan', label: 'Plan', icon: Sparkles },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'connector', label: 'AI Connector', icon: KeyRound },
] as const

type TabId = typeof tabs[number]['id']

const characters = [
  { id: 'c1', name: 'Mara', role: 'Documentary narrator', seed: 'mara-face' },
  { id: 'c2', name: 'Kai', role: 'Channel host', seed: 'kai-face' },
  { id: 'c3', name: 'The Archivist', role: 'Mystery voice', seed: 'archivist-face' },
]

export default function Settings() {
  const { user, usage, toast, reset, prefs, setPrefs, config, syncMe } = useApp()
  const nav = useNavigate()
  const [tab, setTab] = useState<TabId>('profile')
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [notif, setNotif] = useState({ renders: true, weekly: true, product: false, offers: false })
  const [pwCurrent, setPwCurrent] = useState('')
  const [pwNew, setPwNew] = useState('')
  const [pwConfirm, setPwConfirm] = useState('')
  const [pwBusy, setPwBusy] = useState(false)

  const changePassword = async () => {
    if (pwNew.length < 8) { toast('New password must be at least 8 characters.', 'warn'); return }
    if (pwNew !== pwConfirm) { toast('New passwords do not match.', 'warn'); return }
    setPwBusy(true)
    try {
      await apiChangePassword(pwCurrent, pwNew)
      setPwCurrent(''); setPwNew(''); setPwConfirm('')
      await syncMe()
      toast('Password changed. Other sessions were signed out.', 'success')
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Password change failed — is the API server running?', 'warn')
    } finally {
      setPwBusy(false)
    }
  }
  const [apiKey] = useState('ml_live_sk_victor_demo_9f2c')

  return (
    <div>
      <PageHeader eyebrow="Account" title="Settings" sub="Profile, plan, credits, characters and integrations." right={<Badge tone="brand" className="capitalize">{user?.plan} plan</Badge>} />

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <Card className="h-fit p-2">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cn('mb-0.5 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[0.8125rem]', tab === t.id ? 'bg-brand-soft font-semibold text-brand-dark' : 'text-muted hover:bg-black/[.04] hover:text-ink')}>
              <t.icon className="size-4" />{t.label}
            </button>
          ))}
        </Card>

        <div>
          {tab === 'profile' && (
            <Card className="p-5">
              <h2 className="text-sm font-bold">Profile</h2>
              <div className="mt-4 flex items-center gap-4">
                <div className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-xl font-bold text-white">{name[0] ?? 'V'}</div>
                <div><div className="text-sm font-semibold">{name}</div><div className="text-xs text-muted">{email}</div></div>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="First name"><Input value={name} onChange={e => setName(e.target.value)} /></Field>
                <Field label="Email"><Input value={email} onChange={e => setEmail(e.target.value)} /></Field>
                <Field label="Time zone"><Select>{['Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Kolkata'].map(t => <option key={t}>{t}</option>)}</Select></Field>
                <Field label="Interface language"><Select>{['English', 'Spanish', 'German', 'French'].map(t => <option key={t}>{t}</option>)}</Select></Field>
              </div>
              <div className="mt-5 flex gap-2">
                <Button onClick={() => toast('Profile saved.', 'success')}>Save changes</Button>
                <Button variant="danger" onClick={() => { reset(); nav('/login'); toast('Local session reset.', 'info') }}>Reset local data</Button>
              </div>
              <div className="mt-6 border-t border-line pt-5">
                <h3 className="flex items-center gap-2 text-sm font-bold"><KeyRound className="size-4 text-brand" />Password</h3>
                {user?.mustChangePassword && (
                  <p className="mt-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                    You signed in with the bootstrap password — set your own now to finish securing this account. The old one stops working as soon as you change it.
                  </p>
                )}
                {hasApiToken() ? (
                  <div className="mt-3 max-w-sm space-y-3">
                    <Field label="Current password" htmlFor="pw-current"><Input id="pw-current" type="password" autoComplete="current-password" value={pwCurrent} onChange={e => setPwCurrent(e.target.value)} /></Field>
                    <Field label="New password (8+ characters)" htmlFor="pw-new"><Input id="pw-new" type="password" autoComplete="new-password" value={pwNew} onChange={e => setPwNew(e.target.value)} /></Field>
                    <Field label="Confirm new password" htmlFor="pw-confirm"><Input id="pw-confirm" type="password" autoComplete="new-password" value={pwConfirm} onChange={e => setPwConfirm(e.target.value)} /></Field>
                    <Button loading={pwBusy} onClick={() => void changePassword()}>Change password</Button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-muted">Password changes apply to server accounts — sign in on nichepilotlab.com (or a local API server) to manage your password. This browser is in local demo mode.</p>
                )}
              </div>
            </Card>
          )}

          {tab === 'appearance' && (
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-base font-bold">Reading comfort</h2>
                <p className="mt-1 text-sm text-muted">These preferences stay on this device. They apply to every page.</p>

                <div className="mt-5">
                  <div className="flex items-center gap-2 text-sm font-semibold">{prefs.theme === 'dark' ? <Moon className="size-4 text-brand" /> : <Sun className="size-4 text-brand" />}Theme</div>
                  <div role="group" aria-label="Theme" className="mt-2 inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1">
                    {([
                      { id: 'light' as const, label: 'Light', icon: <Sun className="size-4" /> },
                      { id: 'dark' as const, label: 'Dark', icon: <Moon className="size-4" /> },
                    ]).map(o => (
                      <button key={o.id} onClick={() => setPrefs({ theme: o.id })} aria-pressed={prefs.theme === o.id}
                        className={cn('inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors', prefs.theme === o.id ? 'bg-brand text-white shadow-sm' : 'text-muted hover:bg-black/5 hover:text-ink')}>
                        {o.icon}{o.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[0.8125rem] leading-snug text-subtle">First visit follows your operating system's colour scheme. Your choice is remembered on this device.</p>
                </div>

                <div className="mt-5">
                  <div className="flex items-center gap-2 text-sm font-semibold"><Type className="size-4 text-brand" />Text size</div>
                  <div role="group" aria-label="Text size" className="mt-2 inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1">
                    {([
                      { id: 'default', label: 'Default', sample: '100%' },
                      { id: 'large', label: 'Large', sample: '110%' },
                      { id: 'xlarge', label: 'Extra large', sample: '120%' },
                    ] as const).map(o => (
                      <button key={o.id} onClick={() => setPrefs({ textScale: o.id })} aria-pressed={prefs.textScale === o.id}
                        className={cn('min-h-9 rounded-lg px-3.5 text-sm font-medium transition-colors', prefs.textScale === o.id ? 'bg-brand text-white' : 'text-muted hover:bg-black/5 hover:text-ink')}>
                        {o.label} <span className={cn('text-xs', prefs.textScale === o.id ? 'text-white' : 'text-subtle')}>{o.sample}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 rounded-xl bg-panel p-3 text-sm leading-relaxed text-muted">
                    Preview: your script, captions and product pages all grow with this setting. Nothing is cut off — the layout reflows.
                  </p>
                </div>

                <div className="mt-5 space-y-2">
                  <ToggleRow label="Higher contrast" hint="Darker body text and stronger borders for bright rooms." value={prefs.highContrast} onChange={v => setPrefs({ highContrast: v })} />
                  <ToggleRow label="Reduce motion" hint="Turns off slide, shimmer and hover movement." value={prefs.reduceMotion} onChange={v => setPrefs({ reduceMotion: v })} />
                </div>

                <p className="mt-4 text-[0.8125rem] text-muted">Your operating system's “reduce motion” setting is respected even when this is off.</p>
              </Card>

              <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold">Design system</h2>
                  <p className="mt-1 text-sm text-muted">Tokens, type scale and every component state, with live contrast ratios.</p>
                </div>
                <Button variant="outline" icon={<Palette className="size-4" />} onClick={() => nav('/styleguide')}>Open style guide</Button>
              </Card>
            </div>
          )}

          {tab === 'notifications' && (
            <Card className="p-5">
              <h2 className="text-sm font-bold">Notifications</h2>
              <div className="mt-4 space-y-2">
                <ToggleRow label="Render finished" hint="Email me when a video or product is ready." value={notif.renders} onChange={v => setNotif(n => ({ ...n, renders: v }))} />
                <ToggleRow label="Weekly niche digest" hint="Five growing niches every Monday." value={notif.weekly} onChange={v => setNotif(n => ({ ...n, weekly: v }))} />
                <ToggleRow label="Product tips" hint="Occasional playbooks for digital products." value={notif.product} onChange={v => setNotif(n => ({ ...n, product: v }))} />
                <ToggleRow label="Offers and upgrades" hint="Plan discounts and credit packs." value={notif.offers} onChange={v => setNotif(n => ({ ...n, offers: v }))} />
              </div>
            </Card>
          )}

          {tab === 'topups' && (
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-sm font-bold">Credit packs</h2>
                <p className="mt-1 text-xs text-muted">One-time packs, no subscription change.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {[
                    { name: 'HD Pack', price: '$9', sub: '10 videos in 1080p' },
                    { name: 'Image Pack', price: '$12', sub: '100 AI images' },
                    { name: 'Coach Pack', price: '$7', sub: '200 coach credits' },
                  ].map(p => (
                    <div key={p.name} className="rounded-xl border border-line p-4">
                      <div className="text-[0.8125rem] font-bold">{p.name}</div>
                      <div className="mt-1 text-xl font-bold">{p.price}</div>
                      <div className="text-xs text-muted">{p.sub}</div>
                      <Button size="sm" className="mt-3 w-full" onClick={() => toast(`${p.name} added (mock checkout).`, 'success')}>Buy</Button>
                    </div>
                  ))}
                </div>
              </Card>
              <Card className="p-5">
                <h2 className="text-sm font-bold">Auto top-up</h2>
                <p className="mt-1 text-xs text-muted">Automatically buy a pack when credits drop below 10%.</p>
                <div className="mt-3 flex items-center gap-3">
                  <Select className="w-auto"><option>Off</option><option>HD Pack</option><option>Image Pack</option></Select>
                  <Button variant="outline" size="sm" onClick={() => toast('Auto top-up saved.', 'success')}>Save</Button>
                </div>
              </Card>
            </div>
          )}

          {tab === 'characters' && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Saved characters</h2>
                <Button size="sm" variant="outline" icon={<Plus className="size-3.5" />} onClick={() => toast('Character creator opened — mocked.', 'info')}>New character</Button>
              </div>
              <p className="mt-1 text-xs text-muted">Reuse a consistent face or presenter across videos and images.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {characters.map(c => (
                  <div key={c.id} className="overflow-hidden rounded-xl border border-line">
                    <div className="aspect-square" style={{ background: `linear-gradient(135deg, hsl(${c.name.length * 41} 55% 30%), hsl(${c.name.length * 41 + 60} 70% 60%))` }} />
                    <div className="p-3">
                      <div className="text-[0.8125rem] font-semibold">{c.name}</div>
                      <div className="text-xs text-muted">{c.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === 'presets' && (
            <Card className="p-5">
              <h2 className="text-sm font-bold">Presets</h2>
              <p className="mt-1 text-xs text-muted">Save a voice, style and caption combination and apply it in one click.</p>
              <div className="mt-4 space-y-2">
                {[
                  { name: 'Documentary default', d: 'Atlas · Cinematic realism · Bold word-by-word' },
                  { name: 'Shorts fast cut', d: 'Juno · Hyperreal macro · Karaoke highlight' },
                  { name: 'Calm explainer', d: 'Nova · Warm illustration · Clean sentence' },
                ].map(p => (
                  <div key={p.name} className="flex items-center gap-3 rounded-xl border border-line p-3">
                    <div className="min-w-0 flex-1"><div className="text-[0.8125rem] font-semibold">{p.name}</div><div className="text-xs text-muted">{p.d}</div></div>
                    <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => toast('Preset removed.', 'info')} />
                  </div>
                ))}
              </div>
              <Button size="sm" className="mt-3" variant="outline" icon={<Plus className="size-3.5" />} onClick={() => toast('Preset saved from current wizard settings.', 'success')}>Save current wizard as preset</Button>
            </Card>
          )}

          {tab === 'usage' && (
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-sm font-bold">Usage this month</h2>
                <div className="mt-4 space-y-4">
                  <Progress label={`Video minutes (${usage.minutes} used)`} value={(usage.minutes / 40) * 100} />
                  <Progress label={`AI images (${usage.images} of 50)`} value={(usage.images / 50) * 100} />
                  <Progress label={`Coach credits (${usage.coachCredits} left)`} value={(usage.coachCredits / Math.max(1, config.limits.coachCredits)) * 100} />
                  <Progress label={`Trend searches (${usage.trendSearches} left)`} value={(usage.trendSearches / Math.max(1, config.limits.trendSearches)) * 100} />
                  <Progress label={`Product exports (${usage.productsLeft} left)`} value={(usage.productsLeft / Math.max(1, config.limits.products)) * 100} />
                </div>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <div><h2 className="text-sm font-bold">Free videos</h2><p className="text-xs text-muted">One of each format on the Free plan.</p></div>
                  <div className="text-2xl font-bold">{usage.videosLeft}<span className="text-sm font-medium text-muted">/{config.limits.videos}</span></div>
                </div>
              </Card>
            </div>
          )}

          {tab === 'plan' && (
            <div className="space-y-4">
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Badge tone="brand" className="capitalize">{user?.plan} plan</Badge>
                    <h2 className="mt-2 text-lg font-bold">Your subscription</h2>
                    <p className="text-xs text-muted">{user?.plan === 'free' ? 'Renews never — Free forever.' : 'Renews monthly. Cancel anytime.'}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => nav('/pricing')}>Change plan</Button>
                    <Button variant="outline" onClick={() => toast('Billing portal opened — mocked.', 'info')}>Manage billing</Button>
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <h2 className="text-sm font-bold">Payment method</h2>
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-line p-3">
                  <CreditCard className="size-5 text-muted" />
                  <div className="flex-1 text-[0.8125rem]">Visa ending 4242</div>
                  <Button size="sm" variant="outline" onClick={() => toast('Card form opened — mocked.', 'info')}>Update</Button>
                </div>
              </Card>
            </div>
          )}

          {tab === 'team' && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Team members</h2>
                <Button size="sm" variant="outline" icon={<Plus className="size-3.5" />} onClick={() => toast('Invite sent — mocked.', 'success')}>Invite</Button>
              </div>
              <div className="mt-4 divide-y divide-line">
                {[{ n: user?.name ?? 'You', e: user?.email ?? '', r: 'Owner' }, { n: 'Priya S.', e: 'priya@example.com', r: 'Editor' }].map(m => (
                  <div key={m.e} className="flex items-center gap-3 py-2.5">
                    <div className="flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{m.n[0]}</div>
                    <div className="min-w-0 flex-1"><div className="text-[0.8125rem] font-medium">{m.n}</div><div className="text-xs text-muted">{m.e}</div></div>
                    <Badge>{m.r}</Badge>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted">Team seats are available on Premium and Ultimate.</p>
            </Card>
          )}

          {tab === 'connector' && (
            <div className="space-y-4">
              <Card className="p-5">
                <h2 className="text-sm font-bold">MCP API key</h2>
                <p className="mt-1 text-xs text-muted">Let Claude or any MCP client call the suite with your account.</p>
                <div className="mt-3 flex gap-2">
                  <Input readOnly value={apiKey} className="font-mono text-xs" />
                  <Button variant="outline" icon={<Copy className="size-4" />} onClick={() => { navigator.clipboard.writeText(apiKey).then(() => toast('API key copied.', 'success')).catch(() => toast('Copy blocked.', 'warn')) }}>Copy</Button>
                </div>
                <div className="mt-2 text-xs text-muted">Mock key — regenerating is disabled in this clone.</div>
              </Card>
              <Card className="p-5">
                <h2 className="text-sm font-bold">Google Drive</h2>
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-line p-3">
                  <HardDrive className="size-5 text-muted" />
                  <div className="flex-1 text-[0.8125rem]">Renders folder</div>
                  <Button size="sm" variant="outline" onClick={() => toast('Drive connected — mocked.', 'success')}>Connect</Button>
                </div>
              </Card>
              <Card className="p-5">
                <h2 className="text-sm font-bold">ElevenLabs voice key</h2>
                <p className="mt-1 text-xs text-muted">Use your own voice library for narration.</p>
                <div className="mt-3 flex gap-2">
                  <Input placeholder="sk_…" className="font-mono text-xs" />
                  <Button variant="outline" icon={<Check className="size-4" />} onClick={() => toast('Voice key validated — mocked.', 'success')}>Validate</Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
