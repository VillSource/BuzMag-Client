import * as React from "react"
import type { RealtimeHubClient } from "@/lib/realtime/realtime-hub-client"
import type { RealtimeConnectionStatus } from "@/lib/realtime/realtime-types"

export interface RealtimeContextValue {
  status: RealtimeConnectionStatus
  connectionId: string | null
  error: string | null
  isConnected: boolean
  isReconnecting: boolean
  hubUrl: string
  on: RealtimeHubClient["on"]
  invoke: RealtimeHubClient["invoke"]
  send: RealtimeHubClient["send"]
  reconnect: RealtimeHubClient["reconnect"]
}

export const RealtimeContext = React.createContext<RealtimeContextValue | null>(
  null
)

export function useRealtime(): RealtimeContextValue {
  const ctx = React.useContext(RealtimeContext)
  if (!ctx) {
    throw new Error("useRealtime must be used within RealtimeProvider")
  }
  return ctx
}

export function useRealtimeEvent<TArgs extends unknown[] = unknown[]>(
  eventName: string,
  handler: (...args: TArgs) => void,
  enabled = true
): void {
  const { on } = useRealtime()
  const handlerRef = React.useRef(handler)

  React.useLayoutEffect(() => {
    handlerRef.current = handler
  }, [handler])

  React.useEffect(() => {
    if (!enabled) {
      return
    }
    return on<TArgs>(eventName, (...args) => {
      handlerRef.current(...args)
    })
  }, [enabled, eventName, on])
}
