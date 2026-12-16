import { useMemo, useState } from 'react'
import { History as HistoryIcon, Search, Trash2, Play, FileText, MessageSquare, Wand2, Globe2, Image as ImageIcon, FlaskConical } from 'lucide-react'
import { Badge, Button, Card, Input, PageHeader, Tabs } from '../components/ui'
import { useApp } from '../lib/store'
import type { HistoryItem } from '../lib/data'

type Filter = 'all' | HistoryItem['type']

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'video', label: 'Videos' },
  { id: 'image', label: 'Images' },
  { id: 'ebook', label: 'Ebooks' },
  { id: 'planner', label: 'Planners' },
  { id: 'spreadsheet', label: 'Spreadsheets' },
  { id: 'website', label: 'Websites' },
  { id: 'chat', label: 'Chats' },
  { id: 'prompt', label: 'Prompts' },
]

const icons: Record<string, typeof Play> = {
  video: Play, image: ImageIcon, ebook: FileText, planner: FileText, spreadsheet: FileText,
  journal: FileText, workbook: FileText, website: Globe2, chat: MessageSquare, prompt: Wand2, competitor: FlaskConical,
}

export default function HistoryPage() {
  const { history, toast } = useApp()
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')

  const rows = useMemo(() => history.filter(h => (filter === 'all' || h.type === filter) && h.title.toLowerCase().includes(q.toLowerCase())), [history, filter, q])

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="History"
        sub="Everything you've made, in one place. Open an item to continue where you left off."
        right={<Badge tone="brand"><HistoryIcon className="size-3" />{history.length} items</Badge>}
      />

      <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search history" className="pl-9" />
        </div>
        <div className="scrollbar-thin max-w-full overflow-x-auto">
          <Tabs value={filter} onChange={setFilter} tabs={filters.map(f => ({ id: f.id, label: f.label }))} />
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="divide-y divide-line">
          {rows.map(h => {
            const Icon = icons[h.type] ?? FileText
            return (
              <div key={h.id} className="flex items-center gap-3 p-3 hover:bg-panel">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-panel text-brand"><Icon className="size-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.8125rem] font-medium">{h.title}</div>
                  <div className="text-xs capitalize text-muted">{h.type}{h.meta ? ` · ${h.meta}` : ''} · {new Date(h.createdAt).toLocaleDateString()}</div>
                </div>
                <Badge tone={h.status === 'ready' ? 'green' : h.status === 'processing' ? 'amber' : 'gray'}>{h.status}</Badge>
                <Button size="sm" variant="ghost" onClick={() => toast('Opened from history — mocked.', 'info')}>Open</Button>
                <button onClick={() => toast('Delete is disabled in this clone.', 'warn')} className="rounded p-1.5 text-muted hover:bg-red-50 hover:text-red-600"><Trash2 className="size-3.5" /></button>
              </div>
            )
          })}
        </div>
        {rows.length === 0 && <div className="p-10 text-center text-sm text-muted">Nothing here yet.</div>}
      </Card>
    </div>
  )
}
