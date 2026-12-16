import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

type Props = { children: ReactNode }
type State = { error: Error | null }

/**
 * Last-resort boundary. Keeps a bad render from leaving a blank page —
 * especially useful during HMR, where a store/provider edit can reload
 * only part of the tree.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-xl">
          <div className="flex size-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><AlertTriangle className="size-5" /></div>
          <h1 className="mt-4 text-xl font-bold">Something broke on this screen</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Your saved work is untouched. Reload to get back to the dashboard. If it keeps happening,
            reset the local demo data below.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-panel p-3 font-mono text-xs text-muted scrollbar-thin">{String(this.state.error.message || this.state.error)}</pre>
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => location.reload()} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-medium text-white hover:bg-brand-dark">Reload</button>
            <button
              onClick={() => { localStorage.removeItem('makerlab-state-v1'); location.assign('/dashboard') }}
              className="min-h-11 rounded-xl border border-field bg-surface px-4 text-sm font-medium text-ink hover:bg-panel"
            >
              Reset local data
            </button>
          </div>
        </div>
      </div>
    )
  }
}
