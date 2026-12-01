import * as React from "react"
import {
  APP_HUB_EVENTS,
  APP_HUB_METHODS,
  type AppHubClientMethods,
  type AppHubEventHandlerMap,
  type AppHubEventName,
  type AppHubMethodName,
  type AppHubServerEvents,
} from "@/lib/realtime/app-hub-events"
import {
  useRealtime,
  useRealtimeEvent,
} from "@/lib/realtime/realtime-context"

const TYPING_THROTTLE_MS = 3_000
const ALL_APP_HUB_EVENT_NAMES = Object.values(APP_HUB_EVENTS)

export function useAppHubEvent<K extends AppHubEventName>(
  eventName: K,
  handler: (payload: AppHubServerEvents[K]) => void,
  enabled = true
): void {
  useRealtimeEvent<[AppHubServerEvents[K]]>(eventName, handler, enabled)
}

export function useAppHubEventHandlers(
  handlers: AppHubEventHandlerMap,
  enabled = true
): void {
  const { on } = useRealtime()
  const handlersRef = React.useRef(handlers)

  React.useLayoutEffect(() => {
    handlersRef.current = handlers
  }, [handlers])

  React.useEffect(() => {
    if (!enabled) {
      return
    }
    const unsubscribes: Array<() => void> = []
    for (const eventName of ALL_APP_HUB_EVENT_NAMES) {
      const dispose = on<[unknown]>(eventName, (payload) => {
        const fn = handlersRef.current[eventName] as
          | ((arg: unknown) => void)
          | undefined
        fn?.(payload)
      })
      unsubscribes.push(dispose)
    }

    return () => {
      for (const dispose of unsubscribes) {
        dispose()
      }
    }
  }, [enabled, on])
}

export interface AppHubMethods {
  invokeHub: <M extends AppHubMethodName>(
    method: M,
    ...args: AppHubClientMethods[M]
  ) => Promise<void>
  joinChannel: (channelId: string) => Promise<void>
  sendTyping: (channelId: string) => Promise<void>
}

export function useAppHubMethods(): AppHubMethods {
  const { isConnected, invoke } = useRealtime()
  const lastTypingSentRef = React.useRef<Map<string, number>>(new Map())

  const invokeHub = React.useCallback(
    async <M extends AppHubMethodName>(
      method: M,
      ...args: AppHubClientMethods[M]
    ): Promise<void> => {
      if (!isConnected) {
        return
      }
      try {
        await invoke<void>(method, ...args)
      } catch {
        // Ignore transient hub invocation errors during reconnect transitions.
      }
    },
    [invoke, isConnected]
  )

  const joinChannel = React.useCallback(
    async (channelId: string): Promise<void> => {
      if (!channelId) {
        return
      }
      await invokeHub(APP_HUB_METHODS.JoinChannel, channelId)
    },
    [invokeHub]
  )

  const sendTyping = React.useCallback(
    async (channelId: string): Promise<void> => {
      if (!channelId || !isConnected) {
        return
      }
      const now = Date.now()
      const lastSent = lastTypingSentRef.current.get(channelId) ?? 0
      if (now - lastSent < TYPING_THROTTLE_MS) {
        return
      }
      lastTypingSentRef.current.set(channelId, now)
      await invokeHub(APP_HUB_METHODS.Typing, channelId)
    },
    [invokeHub, isConnected]
  )

  return React.useMemo(
    () => ({ invokeHub, joinChannel, sendTyping }),
    [invokeHub, joinChannel, sendTyping]
  )
}

/**
 * Ensures the active SignalR connection joins `channel:{channelId}` on open
 * and re-joins automatically after any SignalR reconnect (`connectionId` change).
 */
export function useChannelRealtimeRoom(channelId: string | undefined): void {
  const { isConnected, connectionId } = useRealtime()
  const { joinChannel } = useAppHubMethods()

  React.useEffect(() => {
    if (!channelId || !isConnected || !connectionId) {
      return
    }
    void joinChannel(channelId)
  }, [channelId, connectionId, isConnected, joinChannel])
}
