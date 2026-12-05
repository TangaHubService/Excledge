/**
 * Capture `beforeinstallprompt` as soon as the app starts: browsers fire it early and the event is
 * lost if no listener exists yet. The install button later asks this store for the saved event.
 */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
let started = false

function emit() {
  for (const listener of listeners) listener()
}

export function initPwaInstallCapture(): void {
  if (started || typeof window === 'undefined') return
  started = true

  window.addEventListener('beforeinstallprompt', (event) => {
    // Chrome shows its own mini-infobar unless the event is prevented.
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    emit()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    emit()
  })
}

export function getInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt
}

export function subscribeInstallPrompt(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable'
  const event = deferredPrompt
  event.prompt()
  const choice = await event.userChoice
  deferredPrompt = null
  emit()
  return choice.outcome
}

/** App is already running as an installed standalone PWA. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches
    || navigatorWithStandalone.standalone === true
}

/** iOS/iPadOS Safari (no `beforeinstallprompt`; manual Add to Home Screen). */
export function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const iosDevice = /iphone|ipad|ipod/i.test(ua)
    // iPadOS 13+ reports a desktop Safari user agent.
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return iosDevice
}
