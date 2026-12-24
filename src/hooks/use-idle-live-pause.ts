import * as React from "react"

export const DEFAULT_LIVE_IDLE_TIMEOUT_MS = 5 * 60 * 1000

const ACTIVITY_EVENTS: ReadonlyArray<keyof WindowEventMap> = [
  "pointerdown",
  "keydown",
  "wheel",
  "touchstart",
  "mousemove",
]

const RESET_THROTTLE_MS = 1000

export interface UseIdleLivePauseOptions {
  enabled: boolean
  timeoutMs?: number
  onIdle: () => void
}

export function useIdleLivePause({
  enabled,
  timeoutMs = DEFAULT_LIVE_IDLE_TIMEOUT_MS,
  onIdle,
}: UseIdleLivePauseOptions) {
  const onIdleRef = React.useRef(onIdle)

  React.useEffect(() => {
    onIdleRef.current = onIdle
  }, [onIdle])

  React.useEffect(() => {
    if (!enabled) return

    let timerId: number | undefined
    let lastResetAt = 0

    const scheduleIdle = () => {
      if (timerId !== undefined) window.clearTimeout(timerId)
      timerId = window.setTimeout(() => {
        onIdleRef.current()
      }, timeoutMs)
    }

    const handleActivity = () => {
      const now = Date.now()
      if (now - lastResetAt < RESET_THROTTLE_MS) return
      lastResetAt = now
      scheduleIdle()
    }

    lastResetAt = Date.now()
    scheduleIdle()

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true })
    }

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId)
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity)
      }
    }
  }, [enabled, timeoutMs])
}
