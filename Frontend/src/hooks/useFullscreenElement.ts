import { useEffect, useState } from 'react'

/**
 * The element currently in browser full screen, if any. Used to portal banners/prompts into it:
 * the browser hides everything outside the full-screen element.
 */
export function useFullscreenElement(): HTMLElement | null {
  const [element, setElement] = useState<HTMLElement | null>(() => {
    if (typeof document === 'undefined') return null
    const current = document.fullscreenElement
    return current instanceof HTMLElement ? current : null
  })

  useEffect(() => {
    const sync = () => {
      const current = document.fullscreenElement
      setElement(current instanceof HTMLElement ? current : null)
    }
    sync()
    document.addEventListener('fullscreenchange', sync)
    // Older Safari fires the prefixed event.
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [])

  return element
}
