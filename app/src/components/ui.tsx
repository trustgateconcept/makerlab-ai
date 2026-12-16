import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { X, Sparkles, Loader2 } from 'lucide-react'

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'soft' | 'outline' | 'ghost' | 'dark' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: ReactNode
}

export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }: BtnProps) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'
  const sizes = {
    sm: 'min-h-9 px-3 text-[0.8125rem]',
    md: 'min-h-11 px-4 text-sm',
    lg: 'min-h-12 px-5 text-base',
  }
  const variants = {
    primary: 'bg-brand text-white hover:bg-brand-dark shadow-sm shadow-brand/25',
    soft: 'bg-brand-soft text-brand-dark hover:bg-brand-soft',
    outline: 'border border-field bg-surface text-ink hover:border-field hover:bg-panel',
    ghost: 'text-muted hover:text-ink hover:bg-black/5',
    dark: 'bg-[#14121f] text-white hover:bg-[#221f36] ring-1 ring-black/10',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100',
  }
  return (
    <button className={cn(base, sizes[size], variants[variant], className)} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } } : undefined}
      className={cn('rounded-2xl border border-line bg-surface', onClick && 'cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand', className)}
    >
      {children}
    </div>
  )
}

export function Badge({ children, tone = 'gray', className }: { children: ReactNode; tone?: 'gray' | 'brand' | 'green' | 'amber' | 'red'; className?: string }) {
  const tones = {
    gray: 'bg-panel text-muted',
    brand: 'bg-brand-soft text-brand-dark',
    green: 'bg-emerald-50 text-emerald-800',
    amber: 'bg-amber-50 text-amber-800',
    red: 'bg-red-50 text-red-700',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>
}

export function PageHeader({ eyebrow, title, sub, right }: { eyebrow?: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-1 text-xs font-bold tracking-[0.14em] text-brand">{eyebrow}</div>}
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight md:text-[2.125rem]">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="block">
      <label htmlFor={htmlFor} className="mb-1.5 block text-[0.8125rem] font-semibold text-ink">{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-[0.8125rem] leading-snug text-subtle">{hint}</p>}
    </div>
  )
}

const fieldCls = 'w-full min-h-11 rounded-xl border border-field bg-surface px-3.5 py-2.5 text-[0.9375rem] text-ink outline-none transition placeholder:text-subtle hover:border-field focus:border-brand focus:ring-4 focus:ring-brand/15'

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldCls, className)} {...rest} />
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldCls, 'min-h-28 resize-y leading-relaxed', className)} {...rest} />
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(fieldCls, 'appearance-none pr-8', className)} {...rest}>{children}</select>
}

export function Tabs<T extends string>({ value, onChange, tabs, className }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string; icon?: ReactNode }[]; className?: string }) {
  return (
    <div className={cn('inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1', className)}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          aria-pressed={value === t.id}
          className={cn('inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors',
            value === t.id ? 'bg-brand text-white shadow-sm' : 'text-muted hover:bg-black/5 hover:text-ink')}>
          {t.icon}{t.label}
        </button>
      ))}
    </div>
  )
}

export function Modal({ open, onClose, children, width = 'max-w-lg', label = 'Dialog' }: { open: boolean; onClose: () => void; children: ReactNode; width?: string; label?: string }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#14121f]/50 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={label} className={cn('max-h-[92vh] w-full overflow-y-auto rounded-3xl bg-surface p-6 shadow-2xl scrollbar-thin', width)} onClick={e => e.stopPropagation()}>
        <div className="-mr-1 -mt-1 mb-3 flex justify-end">
          <button onClick={onClose} aria-label="Close dialog" className="flex size-10 items-center justify-center rounded-xl text-muted transition hover:bg-black/5 hover:text-ink">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Progress({ value, label }: { value: number; label?: string }) {
  return (
    <div>
      {label && <div className="mb-1.5 flex justify-between text-[0.8125rem] font-medium text-muted"><span>{label}</span><span className="tabular-nums">{Math.round(value)}%</span></div>}
      <div className="h-2.5 overflow-hidden rounded-full bg-panel" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Progress'}>
        <div className="h-full rounded-full bg-gradient-to-r from-brand to-fuchsia-500 transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  )
}

export function EmptyState({ icon, title, sub, action }: { icon?: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-field bg-surface/60 px-6 py-14 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">{icon ?? <Sparkles className="size-5" />}</div>
      <h3 className="text-base font-semibold">{title}</h3>
      {sub && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-subtle">{label}</div>
      <div className="mt-1 text-xl font-bold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-[0.8125rem] text-muted">{hint}</div>}
    </div>
  )
}

export function GradientArt({ seed, label, className, ratio = 'aspect-video' }: { seed: string; label?: string; className?: string; ratio?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-xl', ratio, className)}
      style={{ background: `linear-gradient(135deg, hsl(${(seed.length * 47) % 360} 55% 18%), hsl(${(seed.length * 47 + 70) % 360} 75% 52%))` }}>
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 25% 25%, rgba(255,255,255,.5), transparent 35%), radial-gradient(circle at 75% 70%, rgba(255,255,255,.35), transparent 40%)' }} />
      {label && <div className="absolute bottom-2 left-3 right-3 truncate rounded bg-black/35 px-1.5 py-0.5 text-xs font-medium text-white">{label}</div>}
    </div>
  )
}

export function ToggleRow({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-line px-3.5 py-3">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="mt-0.5 text-[0.8125rem] leading-snug text-subtle">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', value ? 'bg-brand' : 'bg-[#b9b3cc]')}
      >
        <span className={cn('absolute top-1 size-5 rounded-full bg-surface shadow transition-all', value ? 'left-[26px]' : 'left-1')} />
      </button>
    </div>
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted" role="status">
      <Loader2 className="size-4 animate-spin" />{label}
    </div>
  )
}
