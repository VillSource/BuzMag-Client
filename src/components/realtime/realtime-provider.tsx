import * as React from "react"
import { useAuth } from "@/lib/auth"
import {
  RealtimeContext,
  type RealtimeContextValue,
  type RealtimeHubClient,
  realtimeHubClient,
} from "@/lib/realtime"

export interface RealtimeProviderProps {
  children: React.ReactNode
  client?: RealtimeHubClient
  enabled?: boolean
}

export function RealtimeProvider({
  children,
  client = realtimeHubClient,
  enabled = true,
}: Readonly<RealtimeProviderProps>) {
  const { isAuthenticated } = useAuth()
  const snapshot = React.useSyncExternalStore(
    client.subscribeState,
    client.getSnapshot,
    client.getSnapshot
  )

  const shouldConnect = enabled && isAuthenticated

  React.useEffect(() => {
    if (!shouldConnect) {
      void client.stop()
      return
    }

    void client.start()
    return () => {
      void client.stop()
    }
  }, [client, shouldConnect])

  const value = React.useMemo<RealtimeContextValue>(
    () => ({
      status: snapshot.status,
      connectionId: snapshot.connectionId,
      error: snapshot.error,
      isConnected: snapshot.status === "connected",
      isReconnecting: snapshot.status === "reconnecting",
      hubUrl: client.hubUrl,
      on: client.on,
      invoke: client.invoke,
      send: client.send,
      reconnect: client.reconnect,
    }),
    [client, snapshot.connectionId, snapshot.error, snapshot.status]
  )

  return <RealtimeContext value={value}>{children}</RealtimeContext>
}
