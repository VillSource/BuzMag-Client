import * as React from "react"
import { APP_HUB_EVENTS } from "@/lib/realtime/app-hub-events"
import {
  useAppHubEvent,
  useAppHubMethods,
} from "@/lib/realtime/use-app-hub"

const TYPING_EXPIRY_MS = 4_500

type ChannelTypingTimers = Map<string, ReturnType<typeof setTimeout>>

class TypingIndicatorStore {
  private readonly typingByChannel = new Map<string, Set<string>>()
  private readonly timersByChannel = new Map<string, ChannelTypingTimers>()
  private readonly listeners = new Set<() => void>()
  private snapshot: Record<string, string[]> = {}

  getSnapshot = (): Record<string, string[]> => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  markTyping(channelId: string, userId: string): void {
    if (!channelId || !userId) {
      return
    }
    let users = this.typingByChannel.get(channelId)
    if (!users) {
      users = new Set()
      this.typingByChannel.set(channelId, users)
    }
    const wasPresent = users.has(userId)
    users.add(userId)

    this.resetUserTimer(channelId, userId)
    if (!wasPresent) {
      this.rebuildSnapshot()
    }
  }

  clearUserTyping(channelId: string, userId: string): void {
    const timers = this.timersByChannel.get(channelId)
    const timer = timers?.get(userId)
    if (timer) {
      clearTimeout(timer)
      timers?.delete(userId)
    }

    const users = this.typingByChannel.get(channelId)
    if (!users || !users.delete(userId)) {
      return
    }
    if (users.size === 0) {
      this.typingByChannel.delete(channelId)
      this.timersByChannel.delete(channelId)
    }
    this.rebuildSnapshot()
  }

  private resetUserTimer(channelId: string, userId: string): void {
    let timers = this.timersByChannel.get(channelId)
    if (!timers) {
      timers = new Map()
      this.timersByChannel.set(channelId, timers)
    }
    const prevTimer = timers.get(userId)
    if (prevTimer) {
      clearTimeout(prevTimer)
    }
    timers.set(
      userId,
      setTimeout(() => {
        this.clearUserTyping(channelId, userId)
      }, TYPING_EXPIRY_MS)
    )
  }

  private rebuildSnapshot(): void {
    const next: Record<string, string[]> = {}
    for (const [channelId, users] of this.typingByChannel) {
      if (users.size > 0) {
        next[channelId] = [...users]
      }
    }
    this.snapshot = next
    for (const listener of this.listeners) {
      listener()
    }
  }
}

export const typingIndicatorStore = new TypingIndicatorStore()

export function useTypingRealtimeListener(currentUserId?: string): void {
  useAppHubEvent(APP_HUB_EVENTS.ChatTypingStarted, (payload) => {
    if (payload.userId && payload.userId !== currentUserId) {
      typingIndicatorStore.markTyping(payload.channelId, payload.userId)
    }
  })

  useAppHubEvent(APP_HUB_EVENTS.ChatMessageCreated, (message) => {
    if (message.channelId && message.authorUserId) {
      typingIndicatorStore.clearUserTyping(
        message.channelId,
        message.authorUserId
      )
    }
  })
}

export function useAllTypingByChannel(): Record<string, string[]> {
  return React.useSyncExternalStore(
    typingIndicatorStore.subscribe,
    typingIndicatorStore.getSnapshot,
    typingIndicatorStore.getSnapshot
  )
}

export function useChannelTyping(channelId: string | undefined): {
  typingUserIds: string[]
  notifyTyping: () => void
} {
  const typingMap = useAllTypingByChannel()
  const { sendTyping } = useAppHubMethods()

  const typingUserIds = React.useMemo(
    () => (channelId ? (typingMap[channelId] ?? []) : []),
    [channelId, typingMap]
  )

  const notifyTyping = React.useCallback(() => {
    if (channelId) {
      void sendTyping(channelId)
    }
  }, [channelId, sendTyping])

  return { typingUserIds, notifyTyping }
}
