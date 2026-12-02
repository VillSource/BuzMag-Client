import * as React from "react"

const LONG_PRESS_MS = 420
const MOVE_CANCEL_PX = 10
const SWIPE_TRIGGER_PX = 44
const SWIPE_MAX_PX = 64

interface GestureSession {
  startX: number
  startY: number
  axis: "none" | "horizontal" | "vertical"
  longPressed: boolean
}

function clampSwipeDelta(dx: number): number {
  const sign = dx >= 0 ? 1 : -1
  const abs = Math.abs(dx)
  if (abs <= SWIPE_TRIGGER_PX) {
    return dx
  }
  return sign * Math.min(SWIPE_MAX_PX, SWIPE_TRIGGER_PX + (abs - SWIPE_TRIGGER_PX) * 0.35)
}

function detectTouchAxis(
  dx: number,
  dy: number
): "none" | "horizontal" | "vertical" {
  const absX = Math.abs(dx)
  const absY = Math.abs(dy)
  if (absY > MOVE_CANCEL_PX && absY >= absX) {
    return "vertical"
  }
  if (absX > MOVE_CANCEL_PX && absX > absY) {
    return "horizontal"
  }
  return "none"
}

function processTouchMoveSession(options: {
  session: GestureSession
  dx: number
  dy: number
  clearTimer: () => void
  onSwipeStart: () => void
  onSwipeDelta: (clamped: number) => void
}) {
  const { session, dx, dy, clearTimer, onSwipeStart, onSwipeDelta } = options
  if (Math.abs(dx) > MOVE_CANCEL_PX || Math.abs(dy) > MOVE_CANCEL_PX) {
    clearTimer()
  }
  if (session.longPressed) {
    return
  }
  if (session.axis === "none") {
    session.axis = detectTouchAxis(dx, dy)
    if (session.axis === "horizontal") {
      onSwipeStart()
    }
  }
  if (session.axis === "horizontal") {
    onSwipeDelta(clampSwipeDelta(dx))
  }
}

function useLongPressTimer(enabled: boolean, onReset: () => void) {
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const scheduleTimer = React.useCallback(
    (callback: () => void, delayMs: number) => {
      clearTimer()
      timerRef.current = setTimeout(callback, delayMs)
    },
    [clearTimer]
  )

  React.useEffect(() => {
    if (!enabled) {
      clearTimer()
      onReset()
    }
    return clearTimer
  }, [clearTimer, enabled, onReset])

  return { clearTimer, scheduleTimer }
}

export interface UseMobileMessageGesturesOptions {
  enabled: boolean
  onLongPress: () => void
  onSwipeReply: () => void
}

export function useMobileMessageGestures({
  enabled,
  onLongPress,
  onSwipeReply,
}: UseMobileMessageGesturesOptions) {
  const [swipeOffsetX, setSwipeOffsetX] = React.useState(0)
  const [isSwiping, setIsSwiping] = React.useState(false)
  const sessionRef = React.useRef<GestureSession | null>(null)
  const offsetRef = React.useRef(0)
  const suppressClickUntilRef = React.useRef(0)

  const resetSession = React.useCallback(() => {
    sessionRef.current = null
    offsetRef.current = 0
  }, [])

  const { clearTimer, scheduleTimer } = useLongPressTimer(enabled, resetSession)

  const handleTouchStart = React.useCallback(
    (event: React.TouchEvent) => {
      if (!enabled || event.touches.length !== 1) {
        return
      }
      const { clientX, clientY } = event.touches[0]
      sessionRef.current = { startX: clientX, startY: clientY, axis: "none", longPressed: false }
      offsetRef.current = 0
      scheduleTimer(() => {
        if (sessionRef.current?.axis === "none") {
          sessionRef.current.longPressed = true
          suppressClickUntilRef.current = Date.now() + 500
          navigator.vibrate?.(15)
          onLongPress()
        }
      }, LONG_PRESS_MS)
    },
    [enabled, onLongPress, scheduleTimer]
  )

  const handleTouchMove = React.useCallback(
    (event: React.TouchEvent) => {
      const session = sessionRef.current
      if (!enabled || !session || event.touches.length !== 1) {
        return
      }
      processTouchMoveSession({
        session,
        dx: event.touches[0].clientX - session.startX,
        dy: event.touches[0].clientY - session.startY,
        clearTimer,
        onSwipeStart: () => setIsSwiping(true),
        onSwipeDelta: (clamped) => {
          offsetRef.current = clamped
          setSwipeOffsetX(clamped)
        },
      })
    },
    [clearTimer, enabled]
  )

  const finishGesture = React.useCallback(
    (allowTrigger: boolean) => {
      clearTimer()
      const session = sessionRef.current
      const reached = Math.abs(offsetRef.current) >= SWIPE_TRIGGER_PX
      resetSession()
      setIsSwiping(false)
      setSwipeOffsetX(0)
      if (session?.axis === "horizontal" || session?.longPressed) {
        suppressClickUntilRef.current = Date.now() + 400
      }
      if (allowTrigger && session?.axis === "horizontal" && reached) {
        navigator.vibrate?.(12)
        onSwipeReply()
      }
    },
    [clearTimer, onSwipeReply, resetSession]
  )

  const handleClickCapture = React.useCallback((e: React.MouseEvent) => {
    if (Date.now() < suppressClickUntilRef.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, [])

  const effectiveOffset = enabled ? swipeOffsetX : 0
  return {
    swipeOffsetX: effectiveOffset,
    isSwiping: enabled && isSwiping,
    isReplyReady: Math.abs(effectiveOffset) >= SWIPE_TRIGGER_PX,
    touchHandlers: enabled
      ? {
          onTouchStart: handleTouchStart,
          onTouchMove: handleTouchMove,
          onTouchEnd: () => finishGesture(true),
          onTouchCancel: () => finishGesture(false),
          onClickCapture: handleClickCapture,
          onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
        }
      : undefined,
  }
}
