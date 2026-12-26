import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useGetPresence } from "@/api/generated/hooks/villsourceBuzMagApi/useGetPresence"
import {
  APP_HUB_EVENTS,
  type PresenceChangedPayload,
} from "@/lib/realtime/app-hub-events"
import { useRealtime } from "@/lib/realtime/realtime-context"
import { useAppHubEvent } from "@/lib/realtime/use-app-hub"

class PresenceStore {
  private snapshot: Record<string, boolean> = {}
  private readonly listeners = new Set<() => void>()

  getSnapshot = (): Record<string, boolean> => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setUserOnline(userId: string, online: boolean): void {
    if (!userId || this.snapshot[userId] === online) {
      return
    }
    this.snapshot = { ...this.snapshot, [userId]: online }
    this.emit()
  }

  mergeBatch(entries: PresenceChangedPayload[]): void {
    let changed = false
    const next = { ...this.snapshot }
    for (const entry of entries) {
      if (entry.userId && next[entry.userId] !== entry.online) {
        next[entry.userId] = entry.online
        changed = true
      }
    }
    if (changed) {
      this.snapshot = next
      this.emit()
    }
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener()
    }
  }
}

export const presenceStore = new PresenceStore()

function parsePresenceResponse(raw: unknown): PresenceChangedPayload[] {
  let list: unknown[] = []
  if (Array.isArray(raw)) {
    list = raw
  } else if (
    typeof raw === "object" &&
    raw !== null &&
    Array.isArray((raw as { data?: unknown }).data)
  ) {
    list = (raw as { data: unknown[] }).data
  }

  const results: PresenceChangedPayload[] = []
  for (const item of list) {
    if (
      typeof item === "object" &&
      item !== null &&
      typeof (item as { userId?: unknown }).userId === "string" &&
      typeof (item as { online?: unknown }).online === "boolean"
    ) {
      results.push({
        userId: (item as { userId: string }).userId,
        online: (item as { online: boolean }).online,
      })
    }
  }
  return results
}

export function usePresenceRealtimeListener(): void {
  const queryClient = useQueryClient()
  const { connectionId } = useRealtime()
  const prevConnIdRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (connectionId && prevConnIdRef.current && prevConnIdRef.current !== connectionId) {
      void queryClient.invalidateQueries({
        queryKey: [{ url: "/api/v1/realtime/presence" }],
      })
    }
    if (connectionId) {
      prevConnIdRef.current = connectionId
    }
  }, [connectionId, queryClient])

  useAppHubEvent(APP_HUB_EVENTS.PresenceChanged, (payload) => {
    if (payload && typeof payload.userId === "string") {
      presenceStore.setUserOnline(payload.userId, Boolean(payload.online))
    }
  })
}

export function usePresenceSnapshot(
  userIds: readonly string[]
): Record<string, boolean> {
  const uniqueIds = React.useMemo(
    () =>
      [...new Set(userIds.filter(Boolean))].toSorted((a, b) =>
        a.localeCompare(b)
      ),
    [userIds]
  )

  const csvIds = uniqueIds.join(",")

  const presenceQuery = useGetPresence<PresenceChangedPayload[]>(
    { query: { userIds: csvIds } },
    {
      query: {
        enabled: csvIds.length > 0,
        staleTime: 60_000,
        select: parsePresenceResponse,
      },
    }
  )

  React.useEffect(() => {
    if (presenceQuery.data && presenceQuery.data.length > 0) {
      presenceStore.mergeBatch(presenceQuery.data)
    }
  }, [presenceQuery.data])

  return React.useSyncExternalStore(
    presenceStore.subscribe,
    presenceStore.getSnapshot,
    presenceStore.getSnapshot
  )
}
