import { useRef, useState } from 'react'
import { Bot, Send, Paperclip, Sparkles, Zap, User, Lock } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Textarea, cn } from '../components/ui'
import { useApp } from '../lib/store'
import { coachAnswer, sleep } from '../lib/mock'
import { UpgradeModal } from '../components/Upgrade'

type Msg = { id: string; role: 'user' | 'assistant'; text: string; at: number }

const starters = [
  { label: 'Pick a faceless niche', q: 'Give me three faceless YouTube niches with low competition.' },
  { label: 'Write a video script', q: 'Write a script skeleton for a video about the ocean.' },
  { label: 'Plan a digital product', q: 'Help me plan a digital product I can sell for $27.' },
]

export default function Coach() {
  const { user, usage, spend, toast } = useApp()
  const [messages, setMessages] = useState<Msg[]>([
    { id: 'm0', role: 'assistant', text: "I'm your AI Coach. I know the whole toolkit — video, images, products, stores and research. What are you trying to build?", at: 0 },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [fast, setFast] = useState(true)
  const [upgrade, setUpgrade] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  const send = async (text?: string) => {
    const body = (text ?? input).trim()
    if (!body) return
    if (user?.plan === 'free' && usage.coachCredits <= 0) { setUpgrade(true); return }
    if (!spend('coachCredits')) { setUpgrade(true); return }

    setMessages(m => [...m, { id: crypto.randomUUID(), role: 'user', text: body, at: Date.now() }])
    setInput('')
    setBusy(true)
    await sleep(fast ? 700 : 1500)
    setMessages(m => [...m, { id: crypto.randomUUID(), role: 'assistant', text: coachAnswer(body), at: Date.now() }])
    setBusy(false)
    window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60)
  }

  return (
    <div>
      <PageHeader
        eyebrow="Automate"
        title="AI Coach"
        sub="Chat with a coach that knows every tool in the suite. Attach a screenshot or a doc and ask for the next step."
        right={<div className="flex items-center gap-2"><Badge tone={usage.coachCredits > 0 ? 'brand' : 'amber'}><Zap className="size-3" />{user?.plan === 'free' ? `${usage.coachCredits} credits` : 'Unlimited'}</Badge></div>}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <Card className="flex h-[640px] flex-col overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2 text-[0.8125rem] font-semibold"><Bot className="size-4 text-brand" />Coach</div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Model</span>
              <button onClick={() => setFast(f => !f)} className={cn('rounded-full px-2.5 py-1 text-xs font-semibold transition', fast ? 'bg-brand text-white' : 'bg-panel text-muted')}>
                {fast ? 'Fast' : 'Deep'}
              </button>
            </div>
          </div>

          <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map(m => (
              <div key={m.id} className={cn('flex gap-2.5', m.role === 'user' && 'flex-row-reverse')}>
                <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-white', m.role === 'user' ? 'bg-gradient-to-br from-amber-400 to-rose-500' : 'bg-gradient-to-br from-brand to-fuchsia-500')}>
                  {m.role === 'user' ? <User className="size-4" /> : <Bot className="size-4" />}
                </div>
                <div className={cn('max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[0.8125rem] leading-relaxed whitespace-pre-wrap',
                  m.role === 'user' ? 'bg-[#14121f] text-white' : 'border border-line bg-panel text-ink')}>
                  {m.text}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-brand to-fuchsia-500 text-white"><Bot className="size-4" /></div>
                <div className="rounded-2xl border border-line bg-panel px-3.5 py-2.5 text-[0.8125rem] text-muted">Thinking…</div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t border-line p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {starters.map(s => (
                <button key={s.label} onClick={() => send(s.q)} className="rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:border-brand hover:text-brand">{s.label}</button>
              ))}
            </div>
            <div className="flex items-end gap-2">
              <Textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
                placeholder="Ask anything… (Enter to send, Shift+Enter for a new line)" className="min-h-[46px] flex-1" />
              <Button variant="outline" className="h-[46px]" icon={<Paperclip className="size-4" />} onClick={() => toast('Attachments are mocked in this clone.', 'info')} />
              <Button className="h-[46px]" loading={busy} onClick={() => send()} icon={<Send className="size-4" />}>Send</Button>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-[0.8125rem] font-bold"><Sparkles className="size-4 text-brand" />What the coach knows</div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
              <li>• Video formats, lengths and plan limits</li>
              <li>• Niche research and outlier patterns</li>
              <li>• Digital product pricing and positioning</li>
              <li>• Shopify theme structure and launch steps</li>
            </ul>
          </Card>
          <Card className="p-4">
            <div className="text-[0.8125rem] font-bold">Credits</div>
            <div className="mt-2 flex items-end gap-1"><span className="text-2xl font-bold">{usage.coachCredits}</span><span className="pb-1 text-xs text-muted">left</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-panel"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (usage.coachCredits / 20) * 100)}%` }} /></div>
            <p className="mt-2 text-xs text-muted">Free plan includes 20 credits a month. One credit per message.</p>
            {user?.plan === 'free' && <Button size="sm" className="mt-3 w-full" onClick={() => setUpgrade(true)}>Get more credits</Button>}
          </Card>
          {user?.plan === 'free' && (
            <Card className="bg-gradient-to-br from-brand-soft to-white p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold"><Lock className="size-3.5 text-brand" />Pro unlock</div>
              <p className="mt-1 text-xs leading-relaxed text-muted">Pro adds 1000 credits a month and the deep model for longer, structured answers.</p>
            </Card>
          )}
        </div>
      </div>

      <UpgradeModal open={upgrade} onClose={() => setUpgrade(false)} />
    </div>
  )
}
