import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Wrench } from 'lucide-react'
import { Button, Card } from './ui'
import { useApp } from '../lib/store'
import { flagOf, toolNames, type ToolId } from '../lib/config'

/**
 * Route-level feature flag. A tool switched to "off" in the owner console
 * disappears from the sidebar and lands here instead of rendering.
 */
export function FeatureGate({ children }: { children: ReactNode }) {
  const { config } = useApp()
  const { pathname } = useLocation()
  const nav = useNavigate()

  if (flagOf(config.flags, pathname) !== 'off') return <>{children}</>

  const name = toolNames[pathname as ToolId] ?? 'This tool'

  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-panel text-muted">
        <Wrench className="size-5" />
      </div>
      <h1 className="text-xl font-bold">{name} is paused</h1>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
        The workspace owner has turned this tool off for now. Nothing you made with it has been deleted —
        your history and exports are still in your account.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button onClick={() => nav('/dashboard')}>Back to dashboard</Button>
        <Button variant="outline" onClick={() => nav('/admin')}>Owner console</Button>
      </div>
    </Card>
  )
}
