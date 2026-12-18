import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import {
  Video, Image, Search, TrendingUp, Store, FlaskConical, Megaphone, Sparkles,
  ShoppingBag, Bot, BookOpen, Settings, History, CircleHelp, LogOut, ChevronLeft,
  Menu, Zap, LayoutDashboard, Wand2, X, CheckCircle2, Info, AlertTriangle, SlidersHorizontal, Globe2,
} from 'lucide-react'
import { cn } from './ui'
import { useApp } from '../lib/store'
import { flagOf } from '../lib/config'

const nav = [
  // Mantra order: Research a niche → Create a product or offer → Run on Autopilot.
  { group: 'NicheFinder', items: [
    { to: '/trend-finder', label: 'Trend Finder', icon: TrendingUp },
    { to: '/faceless-finder', label: 'Faceless Finder', icon: Search },
    { to: '/store-finder', label: 'Store Finder', icon: Store },
    { to: '/product-research', label: 'Product Research', icon: FlaskConical },
    { to: '/ad-library', label: 'Ad Library', icon: Megaphone },
  ]},
  { group: 'Create', items: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/video-maker', label: 'Video Maker', icon: Video },
    { to: '/image-maker', label: 'Image Maker', icon: Image },
    { to: '/product-suite', label: 'Digital Product Suite', icon: ShoppingBag },
    { to: '/prompt-maker', label: 'Prompt Maker', icon: Wand2 },
    { to: '/website-maker', label: 'LaunchPilot', icon: Globe2 },
  ]},
  { group: 'Run on Autopilot', items: [
    { to: '/autopilot', label: 'AutoPilot', icon: Sparkles, badge: 'NEW' },
    { to: '/coach', label: 'AI Coach', icon: Bot },
    { to: '/tutorial', label: 'Tutorial', icon: BookOpen },
  ]},
]

export function Shell({ children }: { children: ReactNode }) {
  const { user, usage, toasts, dismiss, logout, config } = useApp()
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const nav2 = useNavigate()
  const loc = useLocation()

  const credits = user?.plan === 'free' ? `${usage.videosLeft} free videos` : `${usage.minutes} min used`
  const showUpgrade = user?.plan === 'free'
  const pageFlag = flagOf(config.flags, loc.pathname)

  // "NichePilot Lab" → "NichePilot" in ink, "Lab" in the brand colour.
  const parts = config.brand.name.trim().split(/\s+/)
  const lastWord = parts.length > 1 ? parts.pop()! : ''
  const firstWords = parts.join(' ')

  const Side = (
    <div className="flex h-full flex-col">
      <div className={cn('flex items-center gap-2.5 px-5 pb-2 pt-5', collapsed && 'justify-center px-2')}>
        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-fuchsia-500 text-white shadow-lg shadow-brand/30">
          <Sparkles className="size-5" />
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-base font-bold">{firstWords}{firstWords && ' '}<span className="text-brand">{lastWord}</span></div>
            <div className="mt-0.5 truncate text-xs font-medium uppercase tracking-[0.12em] text-subtle">{config.brand.tagline}</div>
          </div>
        )}
      </div>

      <nav className="scrollbar-thin mt-3 flex-1 overflow-y-auto px-2.5" aria-label="Main">
        {nav.map(section => (
          <div key={section.group} className="mb-4">
            {!collapsed && <div className="px-2.5 pb-1.5 text-xs font-bold uppercase tracking-[0.12em] text-subtle">{section.group}</div>}
            {section.items
              .map(item => ({ ...item, flag: flagOf(config.flags, item.to) }))
              .filter(item => item.flag !== 'off')
              .map(item => (
              <NavLink key={item.to} to={item.to} onClick={() => setMobile(false)}
                className={({ isActive }) => cn(
                  'group mb-0.5 flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors',
                  collapsed && 'justify-center px-0',
                  isActive ? 'bg-brand-soft text-brand-dark' : 'text-muted hover:bg-black/[.04] hover:text-ink',
                )}>
                <item.icon className="size-[18px] shrink-0" />
                {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                {!collapsed && item.flag === 'preview' && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200">PREVIEW</span>}
                {!collapsed && item.flag !== 'preview' && item.badge && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{item.badge}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-2.5">
        <div className={cn('mb-2 flex items-center gap-2.5 rounded-xl p-2', collapsed && 'justify-center')}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-sm font-bold text-white">
            {user?.name?.[0] ?? 'V'}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{user?.name ?? 'Guest'}</div>
              <div className="truncate text-[0.8125rem] capitalize text-subtle">{user?.plan ?? 'free'} plan</div>
            </div>
          )}
        </div>
        {!collapsed && showUpgrade && (
          <div className="mb-2 overflow-hidden rounded-2xl bg-gradient-to-br from-[#1d1835] to-[#3b2a7a] p-3.5 text-white">
            <div className="text-sm font-semibold">Unlock the full suite</div>
            <p className="mt-1 text-[0.8125rem] leading-snug text-white/85">{credits} left this month. Pro adds images, products and HD.</p>
            <button onClick={() => nav2('/pricing')} className="mt-2.5 min-h-9 w-full rounded-lg bg-surface text-sm font-semibold text-ink hover:bg-surface/90">See plans</button>
          </div>
        )}
        <NavLink to="/admin" onClick={() => setMobile(false)} title="Owner console"
          className={({ isActive }) => cn('mb-2 flex min-h-9 items-center gap-2 rounded-lg border px-2.5 text-[0.8125rem] font-medium transition-colors', collapsed && 'justify-center px-0',
            isActive ? 'border-brand/40 bg-brand-soft text-brand-dark' : 'border-line text-muted hover:border-field hover:text-ink')}>
          <SlidersHorizontal className="size-4 shrink-0" />{!collapsed && 'Owner console'}
        </NavLink>
        <div className={cn('flex gap-1', collapsed ? 'flex-col' : 'flex-wrap')}>
          {[
            { to: '/settings', icon: Settings, label: 'Settings' },
            { to: '/history', icon: History, label: 'History' },
            { to: '/tutorial', icon: CircleHelp, label: 'Help' },
          ].map(x => (
            <NavLink key={x.to} to={x.to} className="flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.8125rem] font-medium text-muted hover:bg-black/5 hover:text-ink" title={x.label}>
              <x.icon className="size-4" />{!collapsed && x.label}
            </NavLink>
          ))}
          <button onClick={() => { logout(); nav2('/login') }} title="Sign out" className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.8125rem] font-medium text-muted hover:bg-red-50 hover:text-red-700">
            <LogOut className="size-4" />{!collapsed && 'Sign out'}
          </button>
        </div>
        <button onClick={() => setCollapsed(c => !c)} className="mt-2 hidden min-h-9 w-full items-center justify-center gap-1 rounded-lg text-[0.8125rem] text-muted hover:bg-black/5 lg:flex">
          <ChevronLeft className={cn('size-4 transition', collapsed && 'rotate-180')} />{!collapsed && 'Collapse'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="skip-link">Skip to content</a>

      <aside className={cn('sticky top-0 hidden h-screen shrink-0 border-r border-line bg-surface transition-all lg:block', collapsed ? 'w-[76px]' : 'w-[268px]')}>
        {Side}
      </aside>

      {mobile && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobile(false)} />
          <aside className="absolute left-0 top-0 h-full w-[290px] overflow-y-auto border-r border-line bg-surface scrollbar-thin">
            <button onClick={() => setMobile(false)} aria-label="Close menu" className="absolute right-2 top-2 z-10 flex size-10 items-center justify-center rounded-xl text-muted hover:bg-black/5">
              <X className="size-5" />
            </button>
            {Side}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <button onClick={() => setMobile(true)} aria-label="Open menu" className="flex size-10 items-center justify-center rounded-xl hover:bg-black/5"><Menu className="size-5" /></button>
          <span className="truncate text-[0.9375rem] font-bold">{config.brand.name}</span>
        </header>

        {config.banner.enabled && config.banner.message.trim() && (
          <div role="status" className={cn('border-b px-4 py-2.5 text-[0.8125rem] md:px-8',
            config.banner.tone === 'warn' ? 'border-amber-200 bg-amber-50 text-amber-900'
              : config.banner.tone === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-line bg-panel text-muted')}>
            <div className="mx-auto flex max-w-[1240px] items-start gap-2.5">
              {config.banner.tone === 'warn' ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
              <span className="flex-1">{config.banner.message}</span>
              <NavLink to="/admin" onClick={() => setMobile(false)} className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline">Edit</NavLink>
            </div>
          </div>
        )}

        <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 md:px-8 md:py-9">
          {pageFlag === 'preview' && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-[0.8125rem] leading-relaxed text-amber-900">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span><strong className="font-semibold">Preview build.</strong> This tool is still being finished. Data and exports may change before it goes live.</span>
            </div>
          )}
          {children}
        </main>

        <div className="fixed bottom-5 right-5 z-50 flex w-[360px] max-w-[calc(100vw-2.5rem)] flex-col gap-2" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className={cn('flex items-start gap-2.5 rounded-xl border bg-surface p-3.5 text-sm shadow-lg',
              t.kind === 'success' && 'border-emerald-200', t.kind === 'warn' && 'border-amber-200', t.kind === 'info' && 'border-line')}>
              {t.kind === 'success' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" /> : t.kind === 'warn' ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" /> : <Info className="mt-0.5 size-4 shrink-0 text-brand" />}
              <span className="flex-1">{t.message}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="flex size-6 shrink-0 items-center justify-center rounded text-muted hover:bg-black/5 hover:text-ink"><X className="size-4" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function CreditPill() {
  const { usage, user } = useApp()
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.8125rem] font-medium text-muted">
      <Zap className="size-3.5 text-brand" />
      {user?.plan === 'free' ? `${usage.videosLeft} free videos · ${usage.coachCredits} credits` : `${usage.minutes} min used`}
    </div>
  )
}
