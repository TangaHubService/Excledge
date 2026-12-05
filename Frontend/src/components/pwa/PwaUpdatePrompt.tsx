import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { CheckCircle2, RefreshCw, X } from 'lucide-react'
import { useFullscreenElement } from '../../hooks/useFullscreenElement'

/**
 * A new deploy is downloaded in the background; this prompt lets the operator apply it. It never
 * reloads on its own, so a checkout or an invoice edit is not interrupted. The reload only happens
 * after the operator clicks "Update now".
 */
export default function PwaUpdatePrompt() {
  const fullscreenElement = useFullscreenElement()
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      // Check for a new deploy while a long-lived installed window stays open.
      window.setInterval(() => {
        registration.update().catch(() => { /* offline — try again later */ })
      }, 60 * 60 * 1000)
    },
    onRegisterError(error) {
      console.error('[PWA] service worker registration failed:', error)
    },
  })

  useEffect(() => {
    if (!offlineReady) return
    const timer = window.setTimeout(() => setOfflineReady(false), 4000)
    return () => window.clearTimeout(timer)
  }, [offlineReady, setOfflineReady])

  if (!needRefresh && !offlineReady) return null

  const prompt = (
    <div
      className="fixed bottom-4 right-4 z-[80] w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-4 text-foreground shadow-xl animate-in fade-in slide-in-from-bottom-2"
      role="status"
      aria-live="polite"
    >
      {needRefresh ? (
        <>
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RefreshCw className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">A new version is available</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Finish the current sale or invoice before updating. Reloading closes this page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Remind me later"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => { void updateServiceWorker(true) }}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Update now
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
            <CheckCircle2 className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Ready to work offline</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              The app shell is cached. New sales can be queued; payments, refunds, inventory changes,
              reports and RRA/VSDC need a connection.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOfflineReady(false)}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )

  return fullscreenElement ? createPortal(prompt, fullscreenElement) : prompt
}
