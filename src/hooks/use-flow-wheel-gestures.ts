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
const PINCH_ZOOM_SENSITIVITY = 0.012
const MOUSE_ZOOM_SENSITIVITY = 0.0025
const MAX_STEP_EXPONENT = 0.35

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

function isInsideBlockedWheelZone(event: WheelEvent): boolean {
  if (event.deltaY === 0) return true
  if (!(event.target instanceof Element)) return false
  return Boolean(event.target.closest(".nowheel, .react-flow__panel"))
}

function clampExponent(value: number): number {
  return Math.max(-MAX_STEP_EXPONENT, Math.min(MAX_STEP_EXPONENT, value))
}

function computeZoomExponent(event: LegacyWheelEvent, isPinch: boolean): number {
  if (event.deltaMode === 1) return clampExponent(-event.deltaY * 0.06)
  if (event.deltaMode === 2) return clampExponent(-event.deltaY * 0.25)
  const sensitivity =
    isPinch && !isDiscreteMouseNotch(event)
      ? PINCH_ZOOM_SENSITIVITY
      : MOUSE_ZOOM_SENSITIVITY
  return clampExponent(-event.deltaY * sensitivity)
}

function shouldZoomEvent(
  event: LegacyWheelEvent,
  gestureRef: React.MutableRefObject<GestureState>
): { zoom: boolean; isPinch: boolean } {
  const isPinch = event.ctrlKey || event.metaKey
  if (isPinch) return { zoom: true, isPinch: true }
  if (event.shiftKey) return { zoom: false, isPinch: false }

  const now = event.timeStamp || performance.now()
  const kind = classifyWheelGesture(event, gestureRef.current, now)
  gestureRef.current = { kind, lastTime: now }
  return { zoom: kind === "mouse", isPinch: false }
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
      if (isInsideBlockedWheelZone(event)) return
      const decision = shouldZoomEvent(event, gestureRef)
      if (!decision.zoom) return

      event.preventDefault()
      event.stopPropagation()

      const rect = container.getBoundingClientRect()
      const pointerX = event.clientX - rect.left
      const pointerY = event.clientY - rect.top
      const { x, y, zoom } = reactFlow.getViewport()
      const rawZoom = zoom * Math.pow(2, computeZoomExponent(event, decision.isPinch))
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
