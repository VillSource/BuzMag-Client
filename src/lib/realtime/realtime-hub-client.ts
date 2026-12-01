import {
  type HubConnection,
  HubConnectionState,
  type IRetryPolicy,
  type LogLevel,
} from "@microsoft/signalr"
import { getAccessToken } from "@/lib/auth"
import {
  buildHubConnection,
  createRealtimeRetryPolicy,
  formatRealtimeError,
  getStartRetryDelayMs,
  realtimeConfig,
} from "@/lib/realtime/realtime-config"
import { RealtimeSubscriptionStore } from "@/lib/realtime/realtime-store"
import {
  INITIAL_REALTIME_SNAPSHOT,
  type RealtimeHubClientOptions,
  type RealtimeSnapshot,
  type RealtimeStateListener,
} from "@/lib/realtime/realtime-types"

export class RealtimeHubClient {
  readonly hubUrl: string
  private readonly accessTokenFactory: () => Promise<string | null>
  private readonly retryPolicy: IRetryPolicy
  private readonly logLevel: LogLevel
  private readonly store = new RealtimeSubscriptionStore()

  private connection: HubConnection | null = null
  private shouldConnect = false
  private startPromise: Promise<void> | null = null
  private pendingStop: Promise<void> | null = null
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private retryAttempt = 0

  constructor(options: RealtimeHubClientOptions = {}) {
    this.hubUrl = options.hubUrl ?? realtimeConfig.hubUrl
    this.accessTokenFactory = options.accessTokenFactory ?? getAccessToken
    this.retryPolicy = options.retryPolicy ?? createRealtimeRetryPolicy()
    this.logLevel = options.logLevel ?? realtimeConfig.logLevel
  }

  getSnapshot = (): RealtimeSnapshot => this.store.getSnapshot()

  subscribeState = (listener: RealtimeStateListener): (() => void) =>
    this.store.subscribeState(listener)

  on = <TArgs extends unknown[] = unknown[]>(
    eventName: string,
    handler: (...args: TArgs) => void
  ): (() => void) =>
    this.store.addEventListener(eventName, handler, () => this.connection)

  start = (): Promise<void> => {
    this.shouldConnect = true
    this.clearRetryTimer()

    if (this.connection?.state === HubConnectionState.Connected) {
      this.setConnected(this.connection.connectionId)
      return Promise.resolve()
    }
    if (this.startPromise) {
      return this.startPromise
    }

    const connection = this.ensureConnection()
    this.store.updateSnapshot({
      status: this.retryAttempt > 0 ? "reconnecting" : "connecting",
      connectionId: null,
      error: null,
    })

    const promise = this.runStart(connection).finally(() => {
      if (this.startPromise === promise) {
        this.startPromise = null
      }
    })
    this.startPromise = promise
    return promise
  }

  stop = async (): Promise<void> => {
    this.shouldConnect = false
    this.startPromise = null
    this.clearRetryTimer()
    this.retryAttempt = 0
    await this.stopConnectionSafely(this.connection)
    if (!this.shouldConnect) {
      this.store.updateSnapshot(INITIAL_REALTIME_SNAPSHOT)
    }
  }

  reconnect = async (): Promise<void> => {
    await this.stop()
    await this.start()
  }

  invoke = async <TResult = void>(
    methodName: string,
    ...args: unknown[]
  ): Promise<TResult> =>
    this.assertConnected(methodName).invoke<TResult>(methodName, ...args)

  send = async (methodName: string, ...args: unknown[]): Promise<void> =>
    this.assertConnected(methodName).send(methodName, ...args)

  private assertConnected(methodName: string): HubConnection {
    if (
      !this.connection ||
      this.connection.state !== HubConnectionState.Connected
    ) {
      throw new Error(
        `Cannot call hub method "${methodName}" while realtime hub is ${this.getSnapshot().status}.`
      )
    }
    return this.connection
  }

  private ensureConnection(): HubConnection {
    if (this.connection) {
      return this.connection
    }

    const connection = buildHubConnection({
      hubUrl: this.hubUrl,
      accessTokenFactory: this.accessTokenFactory,
      retryPolicy: this.retryPolicy,
      logLevel: this.logLevel,
    })

    this.bindConnectionLifecycle(connection)
    this.store.bindAllToConnection(connection)
    this.connection = connection
    return connection
  }

  private bindConnectionLifecycle(connection: HubConnection): void {
    connection.onreconnecting((err) => {
      if (this.shouldConnect) {
        this.setReconnecting(err)
      }
    })
    connection.onreconnected((connectionId) => {
      if (this.shouldConnect) {
        this.setConnected(connectionId ?? connection.connectionId)
      }
    })
    connection.onclose((err) => {
      if (!this.shouldConnect) {
        this.store.updateSnapshot(INITIAL_REALTIME_SNAPSHOT)
        return
      }
      this.setReconnecting(err)
      this.scheduleRetry()
    })
  }

  private async runStart(connection: HubConnection): Promise<void> {
    if (this.pendingStop) {
      await this.pendingStop
    }
    if (!this.shouldConnect || !this.canStart(connection)) {
      return
    }

    const token = await this.accessTokenFactory()
    if (!this.shouldConnect || !token) {
      this.store.updateSnapshot(INITIAL_REALTIME_SNAPSHOT)
      return
    }

    try {
      await connection.start()
      if (!this.shouldConnect) {
        await this.stopConnectionSafely(connection)
        return
      }
      this.setConnected(connection.connectionId)
    } catch (err: unknown) {
      if (!this.shouldConnect) {
        return
      }
      this.setReconnecting(err)
      this.scheduleRetry()
    }
  }

  private canStart(connection: HubConnection): boolean {
    if (connection.state === HubConnectionState.Connected) {
      this.setConnected(connection.connectionId)
      return false
    }
    return connection.state === HubConnectionState.Disconnected
  }

  private async stopConnectionSafely(
    connection: HubConnection | null
  ): Promise<void> {
    if (!connection || connection.state === HubConnectionState.Disconnected) {
      return
    }
    if (this.pendingStop) {
      await this.pendingStop
      return
    }
    const stopTask = connection
      .stop()
      .catch(() => undefined)
      .finally(() => {
        if (this.pendingStop === stopTask) {
          this.pendingStop = null
        }
      })
    this.pendingStop = stopTask
    await stopTask
  }

  private setConnected(connectionId: string | null | undefined): void {
    this.retryAttempt = 0
    this.store.updateSnapshot({
      status: "connected",
      connectionId: connectionId ?? null,
      error: null,
    })
  }

  private setReconnecting(err: unknown): void {
    this.store.updateSnapshot({
      status: "reconnecting",
      connectionId: null,
      error: err ? formatRealtimeError(err) : null,
    })
  }

  private scheduleRetry(): void {
    if (!this.shouldConnect || this.retryTimer !== null) {
      return
    }
    const delayMs = getStartRetryDelayMs(this.retryAttempt)
    this.retryAttempt += 1
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      if (this.shouldConnect) {
        void this.start()
      }
    }, delayMs)
  }

  private clearRetryTimer(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
  }
}

export const realtimeHubClient = new RealtimeHubClient()
