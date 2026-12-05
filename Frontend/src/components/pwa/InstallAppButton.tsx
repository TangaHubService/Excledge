import { useEffect, useState, useSyncExternalStore } from 'react'
import { Download, Share, Smartphone } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import { getInstallPrompt, promptInstall, subscribeInstallPrompt } from '../../lib/pwaInstall'
import { cn } from '../../lib/utils'

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches
    || navigatorWithStandalone.standalone === true
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const iosDevice = /iphone|ipad|ipod/i.test(ua)
    // iPadOS 13+ reports a desktop Safari user agent.
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return iosDevice
}

/**
 * Shows an install action when the browser can install the app, and Add to Home Screen steps on
 * iOS Safari (which has no `beforeinstallprompt`). Hidden once the app is already installed.
 */
export default function InstallAppButton({ className }: { className?: string }) {
  const installPrompt = useSyncExternalStore(
    subscribeInstallPrompt,
    getInstallPrompt,
    () => null,
  )
  const [installed, setInstalled] = useState(isStandalone)
  const [iosInstructionsOpen, setIosInstructionsOpen] = useState(false)

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const sync = () => setInstalled(isStandalone())
    sync()
    displayMode.addEventListener?.('change', sync)
    window.addEventListener('appinstalled', sync)
    return () => {
      displayMode.removeEventListener?.('change', sync)
      window.removeEventListener('appinstalled', sync)
    }
  }, [])

  if (installed) return null
  const ios = isIosSafari()
  if (!installPrompt && !ios) return null

  const handleClick = async () => {
    if (installPrompt) {
      const outcome = await promptInstall()
      if (outcome === 'accepted') setInstalled(true)
      return
    }
    setIosInstructionsOpen(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={cn('chrome-icon-btn', className)}
        title="Install Excledge on this device"
        aria-label="Install Excledge"
      >
        <Download className="h-[18px] w-[18px]" />
      </button>

      <Dialog open={iosInstructionsOpen} onOpenChange={setIosInstructionsOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              Install on iPhone / iPad
            </DialogTitle>
            <DialogDescription>
              Safari does not show an install button. Add Excledge to your Home Screen from the
              Share menu:
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-3 text-sm text-foreground">
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">1</span>
              <span>
                Open this site in <strong>Safari</strong>.
              </span>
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
              <span>
                Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
              </span>
            </li>
          </ol>
          <p className="text-xs text-muted-foreground">
            The installed app opens full screen and keeps the app shell available offline.
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}
