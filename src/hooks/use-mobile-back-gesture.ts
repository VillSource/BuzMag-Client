import * as React from "react"

interface OverlayHistoryState {
  __shellOverlayId?: string
  [key: string]: unknown
}

export function isShellOverlayHistoryEntry(): boolean {
  if (typeof window === "undefined") {
    return false
  }
  const state = window.history.state as OverlayHistoryState | null
  return Boolean(state && typeof state.__shellOverlayId === "string")
}

export interface UseMobileBackGestureOptions {
  open: boolean
  enabled: boolean
  onClose: () => void
}

/**
 * Integrates mobile fullscreen overlays (command search, notifications, profile)
 * with browser/OS back gestures (`popstate`) so swiping back or pressing the
 * hardware back button closes the active overlay instead of navigating away.
 */
export function useMobileBackGesture({
  open,
  enabled,
  onClose,
}: UseMobileBackGestureOptions) {
  const overlayIdRef = React.useRef<string | null>(null)
  const closedByPopStateRef = React.useRef(false)
  const navigatingAwayRef = React.useRef(false)
  const onCloseRef = React.useRef(onClose)

  React.useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const markNavigatingAway = React.useCallback(() => {
    navigatingAwayRef.current = true
  }, [])

  React.useEffect(() => {
    if (!enabled || !open) {
      return
    }

    const overlayId = `shell-overlay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    overlayIdRef.current = overlayId
    closedByPopStateRef.current = false
    navigatingAwayRef.current = false

    const prevState =
      window.history.state && typeof window.history.state === "object"
        ? (window.history.state as Record<string, unknown>)
        : {}

    const nextState: OverlayHistoryState = {
      ...prevState,
      __shellOverlayId: overlayId,
    }

    if (isShellOverlayHistoryEntry()) {
      window.history.replaceState(nextState, "", window.location.href)
    } else {
      window.history.pushState(nextState, "", window.location.href)
    }

    const handlePopState = () => {
      const currentState = window.history.state as OverlayHistoryState | null
      if (
        overlayIdRef.current === overlayId &&
        currentState?.__shellOverlayId !== overlayId
      ) {
        closedByPopStateRef.current = true
        overlayIdRef.current = null
        onCloseRef.current()
      }
    }

    window.addEventListener("popstate", handlePopState)

    return () => {
      window.removeEventListener("popstate", handlePopState)

      const shouldPopSyntheticEntry =
        !closedByPopStateRef.current &&
        !navigatingAwayRef.current &&
        overlayIdRef.current === overlayId

      overlayIdRef.current = null

      if (shouldPopSyntheticEntry) {
        const currentState = window.history.state as OverlayHistoryState | null
        if (currentState?.__shellOverlayId === overlayId) {
          window.history.back()
        }
      }
    }
  }, [enabled, open])

  return { markNavigatingAway }
}
