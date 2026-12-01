import type { HubConnection } from "@microsoft/signalr"
import {
  INITIAL_REALTIME_SNAPSHOT,
  type RealtimeEventHandler,
  type RealtimeSnapshot,
  type RealtimeStateListener,
} from "@/lib/realtime/realtime-types"

export class RealtimeSubscriptionStore {
  private snapshot: RealtimeSnapshot = INITIAL_REALTIME_SNAPSHOT
  private readonly stateListeners = new Set<RealtimeStateListener>()
  private readonly eventListeners = new Map<string, Set<RealtimeEventHandler>>()

  getSnapshot = (): RealtimeSnapshot => this.snapshot

  subscribeState = (listener: RealtimeStateListener): (() => void) => {
    this.stateListeners.add(listener)
    return () => {
      this.stateListeners.delete(listener)
    }
  }

  updateSnapshot(next: RealtimeSnapshot): void {
    if (
      this.snapshot.status === next.status &&
      this.snapshot.connectionId === next.connectionId &&
      this.snapshot.error === next.error
    ) {
      return
    }
    this.snapshot = next
    for (const listener of this.stateListeners) {
      listener(next)
    }
  }

  addEventListener<TArgs extends unknown[]>(
    eventName: string,
    handler: (...args: TArgs) => void,
    getConnection: () => HubConnection | null
  ): () => void {
    const wrapped = handler as RealtimeEventHandler
    let handlers = this.eventListeners.get(eventName)
    if (!handlers) {
      handlers = new Set()
      this.eventListeners.set(eventName, handlers)
    }
    handlers.add(wrapped)
    getConnection()?.on(eventName, wrapped)

    return () => {
      handlers.delete(wrapped)
      if (handlers.size === 0) {
        this.eventListeners.delete(eventName)
      }
      getConnection()?.off(eventName, wrapped)
    }
  }

  bindAllToConnection(connection: HubConnection): void {
    for (const [eventName, handlers] of this.eventListeners) {
      for (const handler of handlers) {
        connection.on(eventName, handler)
      }
    }
  }
}
