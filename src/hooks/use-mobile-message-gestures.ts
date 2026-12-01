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
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const sessionRef = React.useRef<GestureSession | null>(null)
  const offsetRef = React.useRef(0)

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  React.useEffect(() => clearTimer, [clearTimer])

  const handleTouchStart = React.useCallback(
    (event: React.TouchEvent) => {
      if (!enabled || event.touches.length !== 1) {
        return
      }
      const touch = event.touches[0]
      sessionRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        axis: "none",
        longPressed: false,
      }
      offsetRef.current = 0
      clearTimer()
      timerRef.current = setTimeout(() => {
        if (sessionRef.current?.axis === "none") {
          sessionRef.current.longPressed = true
          navigator.vibrate?.(15)
          onLongPress()
        }
      }, LONG_PRESS_MS)
    },
    [clearTimer, enabled, onLongPress]
  )

  const handleTouchMove = React.useCallback(
    (event: React.TouchEvent) => {
      const session = sessionRef.current
      if (!enabled || !session || event.touches.length !== 1) {
        return
      }
      const dx = event.touches[0].clientX - session.startX
      const dy = event.touches[0].clientY - session.startY
      if (Math.abs(dx) > MOVE_CANCEL_PX || Math.abs(dy) > MOVE_CANCEL_PX) {
        clearTimer()
      }
      if (session.longPressed) {
        return
      }
      if (session.axis === "none") {
        session.axis = detectTouchAxis(dx, dy)
        if (session.axis === "horizontal") {
          setIsSwiping(true)
        }
      }
      if (session.axis === "horizontal") {
        const clamped = clampSwipeDelta(dx)
        offsetRef.current = clamped
        setSwipeOffsetX(clamped)
      }
    },
    [clearTimer, enabled]
  )

  const finishGesture = React.useCallback(
    (allowTrigger: boolean) => {
      clearTimer()
      const wasHorizontal = sessionRef.current?.axis === "horizontal"
      const reachedThreshold = Math.abs(offsetRef.current) >= SWIPE_TRIGGER_PX
      sessionRef.current = null
      offsetRef.current = 0
      setIsSwiping(false)
      setSwipeOffsetX(0)
      if (allowTrigger && wasHorizontal && reachedThreshold) {
        navigator.vibrate?.(12)
        onSwipeReply()
      }
    },
    [clearTimer, onSwipeReply]
  )

  return {
    swipeOffsetX,
    isSwiping,
    isReplyReady: Math.abs(swipeOffsetX) >= SWIPE_TRIGGER_PX,
    touchHandlers: enabled
      ? {
          onTouchStart: handleTouchStart,
          onTouchMove: handleTouchMove,
          onTouchEnd: () => finishGesture(true),
          onTouchCancel: () => finishGesture(false),
          onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
        }
      : undefined,
  }
}
