import { useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { useOnlineStatus } from '../../hooks/useOnlineStatus'

/**
 * Clear, app-wide offline indicator. The POS has its own inline banner (with queue details), so
 * this one is skipped there to avoid stacking two identical messages.
 */
export default function OfflineBanner() {
  const online = useOnlineStatus()
  const location = useLocation()

  if (online) return null
  if (location.pathname.startsWith('/dashboard/pos')) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-2.5 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200"
    >
      <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="leading-relaxed">
        <span className="font-semibold">You are offline.</span>{' '}
        Cached pages stay available and new POS sales are queued to sync when the connection
        returns. Payments, refunds, inventory changes, reports and RRA/VSDC fiscalization need a
        connection.
      </p>
    </div>
  )
}
