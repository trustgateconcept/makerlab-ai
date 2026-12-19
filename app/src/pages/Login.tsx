import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, ArrowRight, Star } from 'lucide-react'
import { Button, Input, Field } from '../components/ui'
import { useApp } from '../lib/store'

export default function Login() {
  const { login, config } = useApp()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const parts = config.brand.name.trim().split(/\s+/)
  const lastWord = parts.length > 1 ? parts.pop()! : ''
  const firstWords = parts.join(' ')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const ok = await login(name, email, password || undefined)
      if (ok) {
        nav('/dashboard')
        return
      }
      setError('Could not sign in. Check your password — if this email is already registered, the password must match it exactly. New here? Use a password of 8+ characters and your first sign-in creates the account.')
    } catch {
      setError('Sign-in failed unexpectedly. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-fuchsia-500 text-white shadow-lg shadow-brand/30"><Sparkles className="size-5" /></div>
            <div className="min-w-0">
              <div className="truncate font-bold">{firstWords}{firstWords && ' '}<span className="text-brand">{lastWord}</span></div>
              <div className="text-xs uppercase tracking-widest text-muted">Clone workspace</div>
            </div>
          </div>
          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">With the API server running this is a real account. Without it, the local demo mode is used — no card required either way.</p>
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <Field label="First name"><Input value={name} onChange={e => { setName(e.target.value); setError('') }} placeholder="Your first name" autoComplete="given-name" /></Field>
            <Field label="Email address"><Input type="email" value={email} onChange={e => { setEmail(e.target.value); setError('') }} placeholder="name@example.com" autoComplete="email" /></Field>
            <Field label="Password" htmlFor="login-password" hint="New here? Your first sign-in creates your free account.">
              <Input id="login-password" type="password" value={password} onChange={e => { setPassword(e.target.value); setError('') }} placeholder="Your password" autoComplete="current-password" />
            </Field>
            <Button className="w-full" size="lg" type="submit" loading={busy} disabled={busy}>Sign in <ArrowRight className="size-4" /></Button>
          </form>
          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-relaxed text-red-800">
              {error}
            </div>
          )}
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-line bg-surface p-3 text-xs text-muted">
            <Star className="size-4 text-amber-500" />
            <span>Server not running? Sign in anyway — the workspace opens in local demo mode and says so in the toast.</span>
          </div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#1b1533] via-[#2c1f61] to-brand lg:block">
        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #fff 0, transparent 30%), radial-gradient(circle at 80% 60%, #fff 0, transparent 35%)' }} />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <div className="max-w-md">
            <h2 className="text-3xl font-bold leading-tight">Research a niche, create a product or offer, run it on Autopilot.</h2>
            <p className="mt-3 text-sm text-white/70">Six formats, ten prompt builders, three research engines and an AI coach — rebuilt from an observed feature tour.</p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs">
              {['9-step video wizard', 'Trend Finder', 'Store Finder', 'AI Coach'].map(x => (
                <span key={x} className="rounded-full border border-white/25 bg-surface/10 px-2.5 py-1">{x}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
