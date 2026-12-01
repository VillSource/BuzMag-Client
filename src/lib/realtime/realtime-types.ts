import type { IRetryPolicy, LogLevel } from "@microsoft/signalr"

export type RealtimeConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"

export interface RealtimeSnapshot {
  status: RealtimeConnectionStatus
  connectionId: string | null
  error: string | null
}

export type RealtimeEventHandler = (...args: unknown[]) => void
export type RealtimeStateListener = (snapshot: RealtimeSnapshot) => void

export interface RealtimeHubClientOptions {
  hubUrl?: string
  accessTokenFactory?: () => Promise<string | null>
  retryPolicy?: IRetryPolicy
  logLevel?: LogLevel
}

export const INITIAL_REALTIME_SNAPSHOT: RealtimeSnapshot = {
  status: "disconnected",
  connectionId: null,
  error: null,
}
