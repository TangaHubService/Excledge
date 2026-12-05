import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Download, Share, Smartphone, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import {
  getInstallPrompt,
  isIosSafari,
  isStandalone,
  promptInstall,
  subscribeInstallPrompt,
} from '../../lib/pwaInstall'
import { useFullscreenElement } from '../../hooks/useFullscreenElement'

/** Dismissal persists; we re-suggest later in case the user changes their mind. */
const DISMISS_KEY = 'pwa-install-banner-dismissed'
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

function isDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY)
    if (!raw) return false
    const at = Number(raw)
    return Number.isFinite(at) && Date.now() - at < DISMISS_MS
  } catch {
    return false
  }
}

/**
 * On page load, suggests installing the app. Only shown when the app isn't already installed and
 * the browser can actually install it (a saved `beforeinstallprompt`) or it's iOS Safari (manual
 * Add to Home Screen). Dismissible; never shown for unsupported browsers or when already standalone.
 */
export default function InstallPromptBanner() {
  const fullscreenElement = useFullscreenElement()
  const installPrompt = useSyncExternalStore(
    subscribeInstallPrompt,
    getInstallPrompt,
    () => null,
  )
  const [installed, setInstalled] = useState(isStandalone)
  const [dismissed, setDismissed] = useState(isDismissed)
  const [iosOpen, setIosOpen] = useState(false)

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const sync = () => setInstalled(isStandalone())
    sync()
    displayMode.addEventListener?.('change', sync)
    const onInstalled = () => { setInstalled(true); setIosOpen(false) }
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      displayMode.removeEventListener?.('change', sync)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const dismiss = useCallback(() => {
    setDismissed(true)
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())) } catch { /* private mode */ }
  }, [])

  const ios = isIosSafari()
  const canInstall = Boolean(installPrompt)
  const show = !installed && !dismissed && (canInstall || ios)

  const handleInstall = async () => {
    if (installPrompt) {
      const outcome = await promptInstall()
      if (outcome === 'accepted') { setInstalled(true); return }
      return
    }
    // iOS Safari has no install API — show Add to Home Screen steps.
    setIosOpen(true)
  }

  const banner = show ? (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[70] w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-4 text-foreground shadow-xl animate-in fade-in slide-in-from-bottom-2"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <img src="/icons/icon-192.png" alt="" className="h-9 w-9 rounded-lg" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Install Excledge</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {canInstall
              ? 'Add it to your home screen for a faster, full-screen app. Sales, payments, inventory and RRA/VSDC still need a connection; offline sales stay queued.'
              : 'Add it to your Home Screen for a faster, full-screen app. Works offline for the app shell; sales and payments still need a connection.'}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Not now"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={dismiss}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={() => { void handleInstall() }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {canInstall ? <Download className="h-3.5 w-3.5" /> : <Share className="h-3.5 w-3.5" />}
          {canInstall ? 'Install' : 'Add to Home Screen'}
        </button>
      </div>
    </div>
  ) : null

  const iosDialog = (
    <Dialog open={iosOpen} onOpenChange={setIosOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-primary" />
            Install on iPhone / iPad
          </DialogTitle>
          <DialogDescription>
            Safari does not show an install button. Add Excledge to your Home Screen from the Share
            menu:
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-3 text-sm text-foreground">
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">1</span>
            <span>Open this site in <strong>Safari</strong>.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">2</span>
            <span className="flex flex-wrap items-center gap-1.5">
              Tap the
              <span className="inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 text-xs font-medium">
                <Share className="h-3 w-3" /> Share
              </span>
              button.
            </span>
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">3</span>
            <span>Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</span>
          </li>
        </ol>
        <p className="text-xs text-muted-foreground">
          The installed app opens full screen and keeps the app shell available offline.
        </p>
      </DialogContent>
    </Dialog>
  )

  const content = (
    <>
      {banner}
      {iosDialog}
    </>
  )

  return fullscreenElement ? createPortal(content, fullscreenElement) : content
}
