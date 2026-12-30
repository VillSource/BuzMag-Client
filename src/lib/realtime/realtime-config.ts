import {
  type HubConnection,
  HubConnectionBuilder,
  type IRetryPolicy,
  LogLevel,
} from "@microsoft/signalr"
import { API_BASE_URL, stripTrailingSlashes } from "@/api/client"
import i18n from "@/lib/i18n"

export const DEFAULT_REALTIME_HUB_PATH = "/api/v1/realtime/hub"

const RECONNECT_RETRY_DELAYS_MS = [0, 2_000, 5_000, 10_000, 20_000, 30_000]
const START_RETRY_DELAYS_MS = [2_000, 5_000, 10_000, 20_000, 30_000]

export function resolveRealtimeHubUrl(
  baseUrl: string = API_BASE_URL,
  hubPath: string = import.meta.env.VITE_REALTIME_HUB_PATH || DEFAULT_REALTIME_HUB_PATH
): string {
  if (/^https?:\/\//i.test(hubPath)) {
    return hubPath
  }
  const normalizedBase = stripTrailingSlashes(baseUrl)
  const normalizedPath = hubPath.startsWith("/") ? hubPath : `/${hubPath}`
  return `${normalizedBase}${normalizedPath}`
}

export function getReconnectRetryDelayMs(attempt: number): number {
  const index = Math.min(Math.max(0, attempt), RECONNECT_RETRY_DELAYS_MS.length - 1)
  return RECONNECT_RETRY_DELAYS_MS[index]
}

export function getStartRetryDelayMs(attempt: number): number {
  const index = Math.min(Math.max(0, attempt), START_RETRY_DELAYS_MS.length - 1)
  return START_RETRY_DELAYS_MS[index]
}

export function createRealtimeRetryPolicy(): IRetryPolicy {
  return {
    nextRetryDelayInMilliseconds: ({ previousRetryCount }) =>
      getReconnectRetryDelayMs(previousRetryCount),
  }
}

export function getRealtimeLogLevel(): LogLevel {
  return import.meta.env.DEV ? LogLevel.Information : LogLevel.Warning
}

export function formatRealtimeError(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message
  }
  if (typeof err === "string" && err.length > 0) {
    return err
  }
  return i18n.t("coreUi.realtime.connectionFailed")
}

export function buildHubConnection(options: {
  hubUrl: string
  accessTokenFactory: () => Promise<string | null>
  retryPolicy: IRetryPolicy
  logLevel: LogLevel
}): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(options.hubUrl, {
      accessTokenFactory: async () => (await options.accessTokenFactory()) ?? "",
    })
    .withAutomaticReconnect(options.retryPolicy)
    .configureLogging(options.logLevel)
    .build()
}

export const realtimeConfig = {
  hubPath: import.meta.env.VITE_REALTIME_HUB_PATH || DEFAULT_REALTIME_HUB_PATH,
  hubUrl: resolveRealtimeHubUrl(),
  logLevel: getRealtimeLogLevel(),
} as const
