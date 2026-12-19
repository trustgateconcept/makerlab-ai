import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle, Check, Copy, Flag, Info, Megaphone, Palette, RotateCcw,
  ShieldCheck, SlidersHorizontal, Sparkles, Wallet, RefreshCw,
} from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Select, ToggleRow, cn } from '../components/ui'
import { useApp } from '../lib/store'
import { accentPresets, contrast, flagOf, shade, tint, parseHex, toolNames, type ToolId, type ToolState } from '../lib/config'
import { planCatalog, type Plan } from '../lib/data'
import { ApiError, apiAdminDeleteUser, apiAdminListUsers, apiAdminSetPlan, apiAdminSetRole, apiRefreshResearch, apiResearchStatus, hasApiToken, type AdminUser } from '../lib/api'

const tiers = planCatalog.filter(p => p.id !== 'free') as { id: Exclude<Plan, 'free'>; name: string }[]

const flagLabels: { id: ToolState; label: string; on: string }[] = [
  { id: 'live', label: 'Live', on: 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300' },
  { id: 'preview', label: 'Preview', on: 'bg-amber-50 text-amber-900 ring-1 ring-amber-300' },
  { id: 'off', label: 'Off', on: 'bg-red-50 text-red-800 ring-1 ring-red-300' },
]

function NumberField({ id, label, hint, value, onChange, unit, min = 0, max = 9999 }: {
  id: string; label: string; hint?: string; value: number
  onChange: (n: number) => void; unit?: string; min?: number; max?: number
}) {
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <div className="relative">
        <Input id={id} type="number" inputMode="numeric" min={min} max={max} value={value}
          onChange={e => onChange(Math.max(min, Math.min(max, Number(e.target.value) || 0)))}
          className={unit ? 'pr-14' : undefined} />
        {unit && <span aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-subtle">{unit}</span>}
      </div>
    </Field>
  )
}

export default function Admin() {
  const {
    config, user, usage, setBrand, setLimits, setPrice, setFlag, setBanner,
    resetOwner, reset, upgrade, grant, toast,
  } = useApp()
  // Privilege controls are owner-only: on the public demo (no server session
  // off-localhost) plan switches and credit grants are disabled.
  const publicDemo = !hasApiToken() && !['localhost', '127.0.0.1'].includes(location.hostname)
  const [copied, setCopied] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([])
  const [usersError, setUsersError] = useState('')
  const [usersLoaded, setUsersLoaded] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [researchStatus, setResearchStatus] = useState<{ mode: string; hasKey: boolean; entries: { key: string; source: string; updatedAt: number }[] } | null>(null)
  const [researchBusy, setResearchBusy] = useState(false)

  const loadUsers = useCallback(async () => {
    try {
      const { users } = await apiAdminListUsers()
      setAdminUsers(users)
      setUsersError('')
    } catch (e) {
      setUsersError(e instanceof ApiError ? e.message : 'Could not load users — sign in as the owner to manage accounts.')
    } finally {
      setUsersLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (publicDemo) return
    void loadUsers()
    apiResearchStatus().then(setResearchStatus).catch(() => {})
  }, [loadUsers, publicDemo])

  const accentOk = parseHex(config.brand.accent) !== null
  const accent = accentOk ? config.brand.accent : '#6d4af5'
  const whiteContrast = contrast(accent, '#ffffff')
  const onSoft = contrast(shade(accent, 0.32), tint(accent))

  const savingPct = (monthly: number, annual: number) => {
    if (monthly <= 0 || annual <= 0) return 0
    return Math.max(0, Math.round((1 - annual / (monthly * 12)) * 100))
  }

  const copyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(config, null, 2))
      .then(() => { setCopied(true); toast('Owner configuration copied as JSON.', 'success'); window.setTimeout(() => setCopied(false), 2000) })
      .catch(() => toast('Clipboard blocked by the browser.', 'warn'))
  }

  return (
    <div>
      <PageHeader
        eyebrow="Owner"
        title="Owner console"
        sub="Change the product without touching code: brand, prices, free limits, which tools are open, and what everyone sees at the top of the app."
        right={<Badge tone="brand"><ShieldCheck className="size-3" />Owner access</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="min-w-0 space-y-4">
          {/* Brand */}
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Palette className="size-5" /></div>
              <div>
                <h2 className="text-base font-bold">Brand</h2>
                <p className="mt-0.5 text-[0.8125rem] text-muted">The name and colour propagate everywhere — sidebar, login, page titles, buttons, focus rings and charts.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Product name" htmlFor="brand-name">
                <Input id="brand-name" value={config.brand.name} maxLength={32}
                  onChange={e => setBrand({ name: e.target.value })} />
              </Field>
              <Field label="Support email" htmlFor="brand-email" hint="Shown on receipts, help and error screens.">
                <Input id="brand-email" type="email" value={config.brand.supportEmail}
                  onChange={e => setBrand({ supportEmail: e.target.value })} />
              </Field>
              <Field label="Tagline" htmlFor="brand-tagline" hint="Used in the browser tab and the sidebar lockup.">
                <Input id="brand-tagline" value={config.brand.tagline} maxLength={48}
                  onChange={e => setBrand({ tagline: e.target.value })} />
              </Field>
              <Field label="Accent colour" htmlFor="brand-accent" hint={accentOk ? `Hex value · white text contrast ${whiteContrast.toFixed(1)}:1` : 'Enter a 6-digit hex, e.g. #6d4af5.'}>
                <div className="flex gap-2">
                  <Input id="brand-accent" value={config.brand.accent} maxLength={7}
                    aria-invalid={!accentOk} onChange={e => setBrand({ accent: e.target.value })}
                    className="font-mono" />
                  <input type="color" aria-label="Pick accent colour" value={accentOk ? accent : '#6d4af5'}
                    onChange={e => setBrand({ accent: e.target.value })}
                    className="h-11 w-12 shrink-0 cursor-pointer rounded-xl border border-field bg-surface p-1" />
                </div>
              </Field>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-subtle">Presets</span>
              {accentPresets.map(h => (
                <button key={h} onClick={() => setBrand({ accent: h })} aria-label={`Use ${h}`} aria-pressed={accent.toLowerCase() === h.toLowerCase()}
                  className={cn('flex size-8 items-center justify-center rounded-full ring-offset-2 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                    accent.toLowerCase() === h.toLowerCase() ? 'ring-2 ring-ink' : 'ring-1 ring-black/10')}
                  style={{ backgroundColor: h }}>
                  {accent.toLowerCase() === h.toLowerCase() && <Check className="size-4 text-white" />}
                </button>
              ))}
            </div>

            {!accentOk && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-[0.8125rem] text-amber-900">
                <AlertTriangle className="size-4 shrink-0" />Not a valid hex colour, so the previous accent is still in use.
              </p>
            )}
            {accentOk && whiteContrast < 4.5 && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-[0.8125rem] text-amber-900">
                <AlertTriangle className="size-4 shrink-0" />
                White text on this accent is {whiteContrast.toFixed(1)}:1 — below the 4.5:1 floor. Buttons would fail the legibility gate.
              </p>
            )}

            {/* Live brand preview */}
            <div className="mt-4 rounded-xl border border-line bg-panel p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-base font-bold">
                    <span className="flex size-7 items-center justify-center rounded-lg text-white" style={{ backgroundColor: accent }}><Sparkles className="size-4" /></span>
                    {config.brand.name || 'Untitled'}
                  </div>
                  <div className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-subtle">{config.brand.tagline || 'Tagline'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: tint(accent), color: shade(accent, 0.32) }}>
                    {onSoft.toFixed(1)}:1 on tint
                  </span>
                  <span className="rounded-xl px-3 py-2 text-[0.8125rem] font-semibold text-white" style={{ backgroundColor: accent }}>Primary action</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Plans */}
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Wallet className="size-5" /></div>
              <div>
                <h2 className="text-base font-bold">Plans and prices</h2>
                <p className="mt-0.5 text-[0.8125rem] text-muted">Drives the upgrade page, the upgrade dialog and every “from $X” line. In production these come from your billing provider, never the browser.</p>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <caption className="sr-only">Editable plan prices</caption>
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-3 text-[0.8125rem] font-semibold text-muted">Tier</th>
                    <th scope="col" className="px-2 py-2 text-[0.8125rem] font-semibold text-muted">Monthly</th>
                    <th scope="col" className="px-2 py-2 text-[0.8125rem] font-semibold text-muted">Annual</th>
                    <th scope="col" className="px-2 py-2 text-[0.8125rem] font-semibold text-muted">Effective</th>
                    <th scope="col" className="px-2 py-2 text-[0.8125rem] font-semibold text-muted">Save</th>
                  </tr>
                </thead>
                <tbody>
                  {tiers.map(t => {
                    const price = config.prices[t.id]
                    return (
                      <tr key={t.id} className="border-b border-line last:border-0">
                        <th scope="row" className="py-2.5 pr-3 text-sm font-semibold">{t.name}</th>
                        <td className="px-2 py-2.5">
                          <Input aria-label={`${t.name} monthly price`} type="number" min={0} max={9999} value={price.monthly}
                            onChange={e => setPrice(t.id, { monthly: Math.max(0, Number(e.target.value) || 0) })}
                            className="min-h-10 w-24 px-2.5 py-1.5 text-sm" />
                        </td>
                        <td className="px-2 py-2.5">
                          <Input aria-label={`${t.name} annual price`} type="number" min={0} max={99999} value={price.annual}
                            onChange={e => setPrice(t.id, { annual: Math.max(0, Number(e.target.value) || 0) })}
                            className="min-h-10 w-24 px-2.5 py-1.5 text-sm" />
                        </td>
                        <td className="px-2 py-2.5 text-[0.8125rem] text-muted">
                          {price.annual > 0 ? `$${Math.round(price.annual / 12)}/mo` : '—'}
                        </td>
                        <td className="px-2 py-2.5">
                          <Badge tone={savingPct(price.monthly, price.annual) >= 40 ? 'green' : 'gray'}>
                            {savingPct(price.monthly, price.annual)}%
                          </Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-subtle">Free stays at $0 — it is the trial.</p>
              <Button size="sm" variant="ghost" icon={<RotateCcw className="size-3.5" />} onClick={() => { resetOwner(); toast('Owner settings reset to defaults.', 'info') }}>
                Reset all settings
              </Button>
            </div>
          </Card>

          {/* Free limits */}
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><SlidersHorizontal className="size-5" /></div>
              <div>
                <h2 className="text-base font-bold">Free plan limits</h2>
                <p className="mt-0.5 text-[0.8125rem] text-muted">The trial you hand out. Lowering a limit clamps anyone above it; raising it applies to new accounts and resets.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <NumberField id="limit-videos" label="Free videos" unit="videos" value={config.limits.videos}
                onChange={n => setLimits({ videos: n })} hint="One of every format is the natural floor." />
              <NumberField id="limit-coach" label="AI Coach credits" unit="credits" value={config.limits.coachCredits}
                onChange={n => setLimits({ coachCredits: n })} />
              <NumberField id="limit-trends" label="Trend searches" unit="/ month" value={config.limits.trendSearches}
                onChange={n => setLimits({ trendSearches: n })} />
              <NumberField id="limit-sites" label="Website builds" unit="sites" value={config.limits.websiteBuilds}
                onChange={n => setLimits({ websiteBuilds: n })} />
              <NumberField id="limit-products" label="Product exports (Free)" unit="exports" value={config.limits.products}
                onChange={n => setLimits({ products: n })} hint="0 = paywall at export; Pro grants 25." />
            </div>

            <div className="mt-4 flex flex-wrap gap-2 rounded-xl bg-panel p-3 text-[0.8125rem] text-muted">
              <span className="font-semibold text-ink">This account:</span>
              <span>{usage.videosLeft} videos</span><span aria-hidden="true">·</span>
              <span>{usage.coachCredits} coach credits</span><span aria-hidden="true">·</span>
              <span>{usage.trendSearches} searches</span><span aria-hidden="true">·</span>
              <span>{usage.websiteBuilds} builds</span>
            </div>
          </Card>

          {/* Feature flags */}
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Flag className="size-5" /></div>
              <div>
                <h2 className="text-base font-bold">Tool availability</h2>
                <p className="mt-0.5 text-[0.8125rem] text-muted">
                  <strong className="font-semibold text-ink">Live</strong> ships normally. <strong className="font-semibold text-ink">Preview</strong> stays open with a notice. <strong className="font-semibold text-ink">Off</strong> disappears from the sidebar and shows a holding page.
                </p>
              </div>
            </div>

            <div className="mt-5 divide-y divide-line">
              {(Object.keys(toolNames) as ToolId[]).map(id => {
                const state = flagOf(config.flags, id) ?? 'live'
                return (
                  <div key={id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="text-[0.8125rem] font-semibold">{toolNames[id]}</div>
                      <div className="text-xs text-subtle">{id}</div>
                    </div>
                    <div role="group" aria-label={`${toolNames[id]} availability`} className="inline-flex gap-1 rounded-xl border border-line bg-surface p-1">
                      {flagLabels.map(f => (
                        <button key={f.id} onClick={() => setFlag(id, f.id)} aria-pressed={state === f.id}
                          className={cn('min-h-8 rounded-lg px-3 text-[0.8125rem] font-medium transition-colors',
                            state === f.id ? f.on : 'text-muted hover:bg-black/5 hover:text-ink')}>
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Announcement */}
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Megaphone className="size-5" /></div>
              <div>
                <h2 className="text-base font-bold">Announcement</h2>
                <p className="mt-0.5 text-[0.8125rem] text-muted">One line at the top of every page. Use it for launches, incidents or a deadline.</p>
              </div>
            </div>

            <div className="mt-4">
              <ToggleRow label="Show the banner" hint="Applies immediately, including to the page you are on." value={config.banner.enabled}
                onChange={v => setBanner({ enabled: v })} />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
              <Field label="Message" htmlFor="banner-message">
                <Input id="banner-message" value={config.banner.message} maxLength={140} disabled={!config.banner.enabled}
                  onChange={e => setBanner({ message: e.target.value })} />
              </Field>
              <Field label="Tone" htmlFor="banner-tone">
                <Select id="banner-tone" value={config.banner.tone} disabled={!config.banner.enabled}
                  onChange={e => setBanner({ tone: e.target.value as 'info' | 'success' | 'warn' })}>
                  <option value="info">Information</option>
                  <option value="success">Good news</option>
                  <option value="warn">Warning</option>
                </Select>
              </Field>
            </div>

            <div className={cn('mt-3 flex items-start gap-2.5 rounded-xl border p-3 text-[0.8125rem]',
              config.banner.tone === 'warn' ? 'border-amber-300 bg-amber-50 text-amber-900' : config.banner.tone === 'success' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-line bg-panel text-muted')}>
              {config.banner.tone === 'warn' ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
              <span>{config.banner.message || 'Your message preview appears here.'}</span>
            </div>
          </Card>
        </div>

        {/* Right rail */}
        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <h2 className="text-base font-bold">Act as a customer</h2>
            <p className="mt-1 text-[0.8125rem] text-muted">Switch this account’s plan to see what each tier unlocks.</p>
            {publicDemo && <p className="mt-2 rounded-lg bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900">Owner-only on the public demo — plans are granted by the workspace owner (or billing), never self-service.</p>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {planCatalog.map(p => (
                <Button key={p.id} size="sm" variant={user?.plan === p.id ? 'soft' : 'outline'}
                  disabled={publicDemo || user?.plan === p.id}
                  onClick={() => { if (upgrade(p.id)) toast(`Viewing as ${p.name}.`, 'success') }}>
                  {user?.plan === p.id ? `${p.name} · now` : p.name}
                </Button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-bold">Grant credits</h2>
            <p className="mt-1 text-[0.8125rem] text-muted">Support gesture, refund or a manual top-up.</p>
            {publicDemo && <p className="mt-2 rounded-lg bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900">Owner-only on the public demo.</p>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" variant="outline" disabled={publicDemo} onClick={() => { grant('videosLeft', 10); toast('Added 10 videos.', 'success') }}>+10 videos</Button>
              <Button size="sm" variant="outline" disabled={publicDemo} onClick={() => { grant('coachCredits', 100); toast('Added 100 coach credits.', 'success') }}>+100 coach</Button>
              <Button size="sm" variant="outline" disabled={publicDemo} onClick={() => { grant('trendSearches', 10); toast('Added 10 searches.', 'success') }}>+10 searches</Button>
              <Button size="sm" variant="outline" disabled={publicDemo} onClick={() => { grant('websiteBuilds', 3); toast('Added 3 builds.', 'success') }}>+3 builds</Button>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-bold">Users</h2>
            <p className="mt-1 text-[0.8125rem] text-muted">Server accounts. Grant Ultimate, change roles, or remove accounts — every action is audited server-side.</p>
            {publicDemo ? (
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">Owner-only on the public demo — sign in as the owner on the deployed backend to manage real accounts.</p>
            ) : usersError ? (
              <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs leading-relaxed text-red-800">{usersError}</p>
            ) : !usersLoaded ? (
              <p className="mt-3 text-sm text-muted">Loading users…</p>
            ) : (
              <div className="mt-3 divide-y divide-line">
                {adminUsers.map(u => (
                  <div key={u.id} className="flex flex-wrap items-center gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[0.8125rem] font-semibold">{u.name} <span className="font-normal text-muted">· {u.email}</span></div>
                      <div className="text-xs text-muted">{u.plan} plan · {u.usage.videosLeft} videos left{u.mustChangePassword ? ' · bootstrap password!' : ''}</div>
                    </div>
                    <Badge tone={u.role === 'admin' ? 'brand' : 'gray'}>{u.role}</Badge>
                    {u.plan !== 'ultimate' && (
                      <Button size="sm" variant="outline" onClick={() => void (async () => { await apiAdminSetPlan(u.id, 'ultimate'); toast(`Ultimate granted to ${u.email}.`, 'success'); await loadUsers() })()}>Ultimate</Button>
                    )}
                    <Button size="sm" variant="ghost" disabled={u.email === user?.email} onClick={() => void (async () => { await apiAdminSetRole(u.id, u.role === 'admin' ? 'user' : 'admin'); toast(`${u.email} is now ${u.role === 'admin' ? 'a regular user' : 'an admin'}.`, 'success'); await loadUsers() })()}>
                      {u.role === 'admin' ? 'Demote' : 'Make admin'}
                    </Button>
                    {confirmDeleteId === u.id ? (
                      <Button size="sm" variant="danger" disabled={u.email === user?.email} onClick={() => void (async () => { await apiAdminDeleteUser(u.id); setConfirmDeleteId(null); toast('User deleted.', 'success'); await loadUsers() })()}>Confirm delete</Button>
                    ) : (
                      <Button size="sm" variant="danger" disabled={u.email === user?.email} onClick={() => setConfirmDeleteId(u.id)}>Delete</Button>
                    )}
                  </div>
                ))}
                {adminUsers.length === 0 && <p className="py-3 text-sm text-muted">No server accounts found.</p>}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-bold">Research data</h2>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">
              {publicDemo
                ? 'Live YouTube ingestion runs on the deployed backend — the public demo shows sample data.'
                : researchStatus?.mode === 'live'
                  ? `Live mode (YouTube Data API, cached 6h). ${researchStatus.entries.length} cached dataset${researchStatus.entries.length === 1 ? '' : 's'}.`
                  : 'Sample mode — set the YOUTUBE_API_KEY Fly secret to switch NicheFinder to live YouTube data.'}
            </p>
            {!publicDemo && (
              <Button size="sm" className="mt-3" variant="outline" icon={<RefreshCw className="size-3.5" />} loading={researchBusy}
                onClick={() => void (async () => {
                  setResearchBusy(true)
                  try {
                    const r = await apiRefreshResearch()
                    toast(r.refreshed ? `Research refreshed (${r.refreshed} datasets).` : 'No API key configured — still serving sample data.', r.refreshed ? 'success' : 'info')
                    const st = await apiResearchStatus().catch(() => null)
                    if (st) setResearchStatus(st)
                  } catch (e) {
                    toast(e instanceof ApiError ? e.message : 'Refresh failed.', 'warn')
                  } finally {
                    setResearchBusy(false)
                  }
                })()}>
                Refresh now
              </Button>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-bold">Guardrails</h2>
            <ul className="mt-3 space-y-2.5 text-[0.8125rem] leading-relaxed text-muted">
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" />Type scale and contrast floor are <strong className="font-semibold text-ink">not</strong> editable here. The <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-ink">check:a11y</code> gate fails the build if a change drops text under 12px or contrast under AA.</li>
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" />Prices entered here are display values. Once billing is real, entitlements must be written by the server after a verified Stripe webhook.</li>
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" />Feature flags hide a tool; they do not revoke data. Everyone keeps their saved work when you turn a tool off.</li>
            </ul>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-bold">Export and reset</h2>
            <p className="mt-1 text-[0.8125rem] text-muted">Configuration travels as JSON — paste it into the backend later.</p>
            <div className="mt-3 flex flex-col gap-2">
              <Button size="sm" variant="outline" icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />} onClick={copyJson}>
                {copied ? 'Copied' : 'Copy config JSON'}
              </Button>
              <Button size="sm" variant="danger" icon={<RotateCcw className="size-4" />} onClick={resetOwner}>Reset owner settings</Button>
              {confirmReset ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                  <p className="text-[0.8125rem] leading-snug text-red-900">Reset the account, usage and history to the seeded demo? Owner settings are kept.</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="danger" onClick={() => { reset(); setConfirmReset(false); toast('Demo data reset.', 'info') }}>Yes, reset</Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button size="sm" variant="danger" icon={<RotateCcw className="size-4" />} onClick={() => setConfirmReset(true)}>Reset demo data</Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
