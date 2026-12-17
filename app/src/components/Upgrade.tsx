import { Button, Card, Modal, cn } from './ui'
import { planCatalog, type Plan } from '../lib/data'
import { useApp } from '../lib/store'
import { Check, Lock, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export function UpgradeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { upgrade, toast, config } = useApp()
  const nav = useNavigate()
  const plans = planCatalog.filter(p => p.id !== 'free').map(p => ({ ...p, ...config.prices[p.id] }))
  return (
    <Modal open={open} onClose={onClose} width="max-w-4xl" label="Upgrade your plan">
      <div className="mb-5 text-center">
        <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Sparkles className="size-5" /></div>
        <h2 className="text-xl font-bold">Upgrade your plan</h2>
        <p className="mt-1 text-sm text-muted">Unlock the makers, more credits and HD output. Cancel anytime.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {plans.map(p => (
          <div key={p.id} className={cn('relative flex flex-col rounded-2xl border p-4', p.id === 'pro' ? 'border-brand shadow-lg shadow-brand/10' : 'border-line')}>
            {p.id === 'pro' && <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-white">MOST POPULAR</div>}
            <div className="text-sm font-bold">{p.name}</div>
            <div className="mt-2 text-2xl font-bold">${p.monthly}<span className="text-xs font-medium text-muted">/mo</span></div>
            <div className="text-xs text-muted">or ${p.annual}/year</div>
            <ul className="mt-3 flex-1 space-y-1.5">
              {p.features.slice(0, 5).map(f => <li key={f} className="flex gap-1.5 text-xs text-muted"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-700" />{f}</li>)}
            </ul>
            <Button className="mt-4 w-full" variant={p.id === 'pro' ? 'primary' : 'outline'}
              onClick={() => { if (upgrade(p.id as Plan)) { toast(`You're on ${p.name}. Everything is unlocked.`, 'success'); onClose() } }}>
              Choose {p.name}
            </Button>
          </div>
        ))}
      </div>
      <div className="mt-4 text-center text-xs text-muted">
        <button onClick={() => { onClose(); nav('/pricing') }} className="underline hover:text-ink">Compare all plans and credit packs</button>
      </div>
    </Modal>
  )
}

export function LockedFeature({ title, desc, onUpgrade }: { title: string; desc: string; onUpgrade: () => void }) {
  return (
    <Card className="p-8 text-center">
      <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Lock className="size-5" /></div>
      <h3 className="text-lg font-bold">{title} is a Pro feature</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{desc}</p>
      <Button className="mt-4" onClick={onUpgrade}>Upgrade to unlock</Button>
    </Card>
  )
}
