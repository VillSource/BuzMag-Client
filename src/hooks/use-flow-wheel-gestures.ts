import * as React from "react"
import { useReactFlow } from "@xyflow/react"

type WheelGestureKind = "mouse" | "trackpad"

interface LegacyWheelEvent extends WheelEvent {
  wheelDeltaY?: number
}

interface GestureState {
  kind: WheelGestureKind
  lastTime: number
}

const GESTURE_LOCK_MS = 160

function isDiscreteMouseNotch(event: LegacyWheelEvent): boolean {
  if (event.deltaMode !== 0) return true
  if (event.deltaX !== 0) return false
  const absY = Math.abs(event.deltaY)
  if (absY < 40) return false

  const legacyDeltaY = event.wheelDeltaY
  if (typeof legacyDeltaY === "number" && legacyDeltaY !== 0) {
    return Math.abs(legacyDeltaY) % 120 === 0
  }
  return Number.isInteger(absY) && (absY % 100 === 0 || absY % 120 === 0)
}

function classifyWheelGesture(
  event: LegacyWheelEvent,
  state: GestureState,
  now: number
): WheelGestureKind {
  const withinSession = now - state.lastTime < GESTURE_LOCK_MS
  if (withinSession) {
    return event.deltaX !== 0 ? "trackpad" : state.kind
  }
  return isDiscreteMouseNotch(event) ? "mouse" : "trackpad"
}

function shouldSkipWheelZoom(event: WheelEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return true
  if (event.deltaY === 0) return true
  if (!(event.target instanceof Element)) return false
  return Boolean(event.target.closest(".nowheel, .react-flow__panel"))
}

function computeWheelZoomDelta(event: WheelEvent): number {
  if (event.deltaMode === 1) return -event.deltaY * 0.05
  if (event.deltaMode === 2) return -event.deltaY
  return -event.deltaY * 0.002
}

export function useFlowWheelGestures(options: {
  containerRef: React.RefObject<HTMLDivElement | null>
  minZoom: number
  maxZoom: number
}) {
  const { containerRef, minZoom, maxZoom } = options
  const reactFlow = useReactFlow()
  const gestureRef = React.useRef<GestureState>({
    kind: "trackpad",
    lastTime: 0,
  })

  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleWheel = (event: WheelEvent) => {
      if (shouldSkipWheelZoom(event)) return

      const now = event.timeStamp || performance.now()
      const kind = classifyWheelGesture(event, gestureRef.current, now)
      gestureRef.current = { kind, lastTime: now }

      if (kind !== "mouse") return

      event.preventDefault()
      event.stopPropagation()

      const rect = container.getBoundingClientRect()
      const pointerX = event.clientX - rect.left
      const pointerY = event.clientY - rect.top
      const { x, y, zoom } = reactFlow.getViewport()
      const rawZoom = zoom * Math.pow(2, computeWheelZoomDelta(event))
      const nextZoom = Math.min(maxZoom, Math.max(minZoom, rawZoom))
      if (nextZoom === zoom) return

      const scaleRatio = nextZoom / zoom
      void reactFlow.setViewport({
        x: pointerX - (pointerX - x) * scaleRatio,
        y: pointerY - (pointerY - y) * scaleRatio,
        zoom: nextZoom,
      })
    }

    container.addEventListener("wheel", handleWheel, {
      capture: true,
      passive: false,
    })
    return () => {
      container.removeEventListener("wheel", handleWheel, { capture: true })
    }
  }, [containerRef, maxZoom, minZoom, reactFlow])
}
