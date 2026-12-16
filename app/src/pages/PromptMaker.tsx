import { useMemo, useState } from 'react'
import { Wand2, Copy, Check, Sparkles, BookOpen, History as HistoryIcon } from 'lucide-react'
import { Badge, Button, Card, Field, Input, PageHeader, Select, Textarea, cn } from '../components/ui'
import { promptCategories, promptTools } from '../lib/data'
import { useApp } from '../lib/store'

export default function PromptMaker() {
  const { addHistory, toast } = useApp()
  const [tool, setTool] = useState(promptTools[0].id)
  const [category, setCategory] = useState(promptCategories[0])
  const [topic, setTopic] = useState('faceless YouTube channel about ancient history')
  const [audience, setAudience] = useState('curious 25–44 year olds')
  const [tone, setTone] = useState('Documentary, confident, no hype')
  const [output, setOutput] = useState('')
  const [copied, setCopied] = useState(false)
  const [recent, setRecent] = useState<{ id: string; label: string; tool: string; prompt: string }[]>([])

  const activeTool = useMemo(() => promptTools.find(t => t.id === tool)!, [tool])

  const build = () => {
    const p = [
      `You are an expert ${category.toLowerCase()} strategist working inside ${activeTool.name}.`,
      '',
      `Task: Build a ${category.toLowerCase()} for: ${topic}.`,
      `Audience: ${audience}.`,
      `Tone: ${tone}.`,
      '',
      'Requirements:',
      '1. Start with a single-sentence promise that states the outcome.',
      '2. Give 5 concrete options, each with a one-line rationale.',
      '3. Include the exact structure or steps to execute the best option.',
      '4. Flag the most common mistake and how to avoid it.',
      '5. Keep every sentence specific — no filler, no generic advice.',
      '',
      'Output as clean markdown with short headings. Do not explain what you are about to do.',
    ].join('\n')
    setOutput(p)
    setCopied(false)
    const item = { id: Math.random().toString(36).slice(2, 8), label: `${category} — ${topic.slice(0, 36)}`, tool: activeTool.name, prompt: p }
    setRecent(r => [item, ...r].slice(0, 6))
    addHistory({ type: 'prompt', title: item.label, status: 'ready', meta: activeTool.name })
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      toast('Prompt copied to clipboard.', 'success')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast('Clipboard blocked by the browser — select the text and copy manually.', 'warn')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Create"
        title="Prompt Maker"
        sub="Build production-ready prompts for the AI tool you already use. Pick a target, describe the job, copy the prompt."
        right={<Badge tone="brand"><Wand2 className="size-3" />{promptTools.length} tools</Badge>}
      />

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {promptTools.map(t => (
          <button key={t.id} onClick={() => setTool(t.id)}
            className={cn('rounded-xl border p-3 text-left transition', tool === t.id ? 'border-brand bg-brand-soft/50 ring-1 ring-brand' : 'border-line bg-surface hover:border-field')}>
            <div className="text-[0.8125rem] font-semibold">{t.name}</div>
            <div className="mt-0.5 text-xs leading-snug text-muted line-clamp-2">{t.desc}</div>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit p-5">
          <h2 className="text-sm font-bold">Prompt settings</h2>
          <div className="mt-4 space-y-4">
            <Field label="What are you making?"><Select value={category} onChange={e => setCategory(e.target.value)}>{promptCategories.map(c => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Subject"><Input value={topic} onChange={e => setTopic(e.target.value)} /></Field>
            <Field label="Audience"><Input value={audience} onChange={e => setAudience(e.target.value)} /></Field>
            <Field label="Tone"><Input value={tone} onChange={e => setTone(e.target.value)} /></Field>
            <Button className="w-full" onClick={build} icon={<Sparkles className="size-4" />}>Build prompt for {activeTool.name}</Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold"><Wand2 className="size-4 text-brand" />Generated prompt</h2>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={copy} disabled={!output} icon={copied ? <Check className="size-3.5 text-emerald-700" /> : <Copy className="size-3.5" />}>{copied ? 'Copied' : 'Copy'}</Button>
                <Button size="sm" variant="ghost" onClick={build} disabled={!output}>Regenerate</Button>
              </div>
            </div>
            <Textarea readOnly value={output} placeholder="Fill in the settings and build a prompt — it will appear here, ready to paste into the target tool." className="min-h-[340px] font-mono text-xs leading-relaxed" />
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 text-[0.8125rem] font-bold"><BookOpen className="size-4 text-brand" />Prompt library</div>
              <div className="space-y-1.5">
                {promptCategories.slice(0, 5).map(c => (
                  <button key={c} onClick={() => { setCategory(c); build() }} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-muted hover:bg-panel hover:text-ink">
                    {c}<span className="text-xs">→</span>
                  </button>
                ))}
              </div>
            </Card>
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 text-[0.8125rem] font-bold"><HistoryIcon className="size-4 text-brand" />Recent</div>
              {recent.length === 0 && <p className="text-xs text-muted">Built prompts appear here.</p>}
              <div className="space-y-1.5">
                {recent.map(r => (
                  <button key={r.id} onClick={() => { setOutput(r.prompt); setTool(promptTools.find(t => t.name === r.tool)?.id ?? tool) }} className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-xs text-muted hover:bg-panel hover:text-ink">
                    {r.label}
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
