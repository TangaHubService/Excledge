import { createPortal } from 'react-dom'
import { ToastContainer, type ToastContainerProps } from 'react-toastify'
import { useFullscreenElement } from '../../hooks/useFullscreenElement'

/**
 * Toasts normally render in the page next to the dashboard layout. While an element is in
 * browser full screen the browser hides everything outside that element, so the container is
 * portalled into the full-screen element instead. That keeps "product added", payment errors,
 * offline sync notices and the rest visible on a full-screen POS.
 */
export default function FullscreenAwareToastContainer(props: ToastContainerProps) {
  const fullscreenElement = useFullscreenElement()

  const container = (
    <ToastContainer
      {...props}
      // The "mt-14" used in the dashboard clears the header; full screen has no header.
      className={fullscreenElement ? 'mt-2' : props.className}
    />
  )

  return fullscreenElement ? createPortal(container, fullscreenElement) : container
}
