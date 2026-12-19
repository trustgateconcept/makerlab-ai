import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, ArrowRight, Star } from 'lucide-react'
import { Button, Input, Field } from '../components/ui'
import { useApp } from '../lib/store'
import { ApiError, apiForgotPassword, apiResetPassword } from '../lib/api'

export default function Login() {
  const { login, config, toast } = useApp()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showReset, setShowReset] = useState(false)
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [resetBusy, setResetBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const parts = config.brand.name.trim().split(/\s+/)
  const lastWord = parts.length > 1 ? parts.pop()! : ''
  const firstWords = parts.join(' ')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const res = await login(name, email, password || undefined)
      if (res === 'ok') {
        nav('/dashboard')
        return
      }
      if (res === 'change-required') {
        toast('Welcome — set your own password to finish securing this account.', 'warn')
        nav('/settings')
        return
      }
      setError('Could not sign in. Check your password — if this email is already registered, the password must match it exactly. New here? Use a password of 8+ characters and your first sign-in creates the account.')
    } catch {
      setError('Sign-in failed unexpectedly. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const requestCode = async () => {
    if (!email.trim()) { setError('Enter your email above first, then request a code.'); return }
    setResetBusy(true)
    setError('')
    setNotice('')
    try {
      await apiForgotPassword(email.trim())
      setNotice('If an account exists for that email, a 6-digit code is on its way (valid 15 minutes).')
    } catch {
      setError('Could not request a code — the API server may be unreachable.')
    } finally {
      setResetBusy(false)
    }
  }

  const doReset = async () => {
    if (resetCode.trim().length !== 6) { setError('Enter the 6-digit code from your email.'); return }
    if (newPassword.length < 8) { setError('New password must be at least 8 characters.'); return }
    setResetBusy(true)
    setError('')
    setNotice('')
    try {
      await apiResetPassword(email.trim(), resetCode.trim(), newPassword)
      setNotice('Password updated — sign in with your new password.')
      setPassword('')
      setResetCode('')
      setNewPassword('')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Reset failed — is the API server running?')
    } finally {
      setResetBusy(false)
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
            <div className="flex justify-end">
              <button type="button" onClick={() => setShowReset(s => !s)} className="text-xs font-medium text-brand hover:underline underline-offset-2">Forgot password?</button>
            </div>
            <Button className="w-full" size="lg" type="submit" loading={busy} disabled={busy}>Sign in <ArrowRight className="size-4" /></Button>
          </form>
          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-relaxed text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-relaxed text-emerald-900">
              {notice}
            </div>
          )}
          {showReset && (
            <div className="mt-4 rounded-xl border border-line bg-panel p-4">
              <div className="text-sm font-bold">Reset by email code</div>
              <p className="mt-1 text-xs leading-relaxed text-muted">We&apos;ll email a 6-digit code to the address above (valid 15 minutes). No account for that email? Nothing is sent.</p>
              <div className="mt-3 space-y-3">
                <Button size="sm" variant="outline" loading={resetBusy} onClick={() => void requestCode()}>Email me a code</Button>
                <Field label="6-digit code" htmlFor="reset-code">
                  <Input id="reset-code" inputMode="numeric" maxLength={6} value={resetCode} onChange={e => setResetCode(e.target.value)} placeholder="123456" />
                </Field>
                <Field label="New password (8+ characters)" htmlFor="reset-new">
                  <Input id="reset-new" type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Your new password" />
                </Field>
                <Button size="sm" loading={resetBusy} onClick={() => void doReset()}>Reset password</Button>
              </div>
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
