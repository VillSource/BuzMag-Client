import { useQueryClient } from "@tanstack/react-query"
import type { NotificationItem } from "@/adapters/types"
import { markAllNotificationsRead } from "@/api/generated/clients/notifications/markAllNotificationsRead"
import { markNotificationRead } from "@/api/generated/clients/notifications/markNotificationRead"
import {
  getUnreadNotificationCountQueryKey,
  useGetUnreadNotificationCount,
} from "@/api/generated/hooks/notifications/useGetUnreadNotificationCount"
import {
  listNotificationsQueryKey,
  useListNotifications,
} from "@/api/generated/hooks/notifications/useListNotifications"
import { useMarkAllNotificationsRead } from "@/api/generated/hooks/notifications/useMarkAllNotificationsRead"
import { useMarkNotificationRead } from "@/api/generated/hooks/notifications/useMarkNotificationRead"
import { toast } from "@/components/ui/toast"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"
import {
  mapRealtimeNotificationToItem,
  parseNotificationsListResponse,
  parseUnreadNotificationCountResponse,
} from "@/lib/notifications/notification-api-parsers"
import { APP_HUB_EVENTS, useAppHubEvent } from "@/lib/realtime"

const DEFAULT_NOTIFICATIONS_QUERY = { page: 1, pageSize: 50 } as const

function setNotificationReadFlag(item: NotificationItem, targetId?: string): NotificationItem {
  if (targetId && item.id !== targetId) {
    return item
  }
  if (item.read) {
    return item
  }
  return { ...item, read: true }
}

export function useNotificationsListQuery(enabled = true) {
  return useListNotifications<NotificationItem[]>(
    { query: DEFAULT_NOTIFICATIONS_QUERY },
    {
      query: {
        enabled,
        select: parseNotificationsListResponse,
      },
    }
  )
}

export function useUnreadNotificationCountQuery(enabled = true) {
  return useGetUnreadNotificationCount<number>({
    query: {
      enabled,
      select: parseUnreadNotificationCountResponse,
    },
  })
}

function invalidateNotificationQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({
    queryKey: [{ url: "/api/v1/notifications" }],
  })
  void queryClient.invalidateQueries({
    queryKey: getUnreadNotificationCountQueryKey(),
  })
}

export function useMarkSingleNotificationReadMutation() {
  const queryClient = useQueryClient()
  const listKey = listNotificationsQueryKey({
    query: DEFAULT_NOTIFICATIONS_QUERY,
  })

  return useMarkNotificationRead({
    mutation: {
      mutationFn: ({ path }) => markNotificationRead({ path, throwOnError: true }).unwrap(),
      onMutate: async ({ path }) => {
        await queryClient.cancelQueries({ queryKey: listKey })
        const previous = queryClient.getQueryData(listKey)
        queryClient.setQueryData(listKey, (old: unknown) =>
          parseNotificationsListResponse(old).map((item) => setNotificationReadFlag(item, path.id))
        )
        queryClient.setQueryData(getUnreadNotificationCountQueryKey(), (old: unknown) =>
          Math.max(0, parseUnreadNotificationCountResponse(old) - 1)
        )
        return { previous }
      },
      onError: (_err, _vars, context) => {
        if (context?.previous !== undefined) {
          queryClient.setQueryData(listKey, context.previous)
        }
      },
      onSettled: () => {
        invalidateNotificationQueries(queryClient)
      },
    },
  })
}

export function useMarkAllNotificationsAsReadMutation() {
  const queryClient = useQueryClient()
  const listKey = listNotificationsQueryKey({
    query: DEFAULT_NOTIFICATIONS_QUERY,
  })

  return useMarkAllNotificationsRead({
    mutation: {
      mutationFn: () => markAllNotificationsRead({ throwOnError: true }).unwrap(),
      onMutate: async () => {
        await queryClient.cancelQueries({ queryKey: listKey })
        const previous = queryClient.getQueryData(listKey)
        queryClient.setQueryData(listKey, (old: unknown) =>
          parseNotificationsListResponse(old).map((item) => setNotificationReadFlag(item))
        )
        queryClient.setQueryData(getUnreadNotificationCountQueryKey(), 0)
        return { previous }
      },
      onError: (_err, _vars, context) => {
        if (context?.previous !== undefined) {
          queryClient.setQueryData(listKey, context.previous)
        }
      },
      onSettled: () => {
        invalidateNotificationQueries(queryClient)
      },
    },
  })
}

export function useNotificationsRealtimeListener(): void {
  const queryClient = useQueryClient()

  useAppHubEvent(APP_HUB_EVENTS.NotificationCreated, (payload) => {
    if (!payload?.id) {
      return
    }
    const incoming = mapRealtimeNotificationToItem(payload)
    const listKey = listNotificationsQueryKey({
      query: DEFAULT_NOTIFICATIONS_QUERY,
    })

    let wasInserted = false
    queryClient.setQueryData(listKey, (old: unknown) => {
      const existing = parseNotificationsListResponse(old)
      if (existing.some((item) => item.id === incoming.id)) {
        return existing
      }
      wasInserted = true
      return [incoming, ...existing]
    })

    if (wasInserted) {
      queryClient.setQueryData(
        getUnreadNotificationCountQueryKey(),
        (old: unknown) => parseUnreadNotificationCountResponse(old) + 1
      )
    } else {
      void queryClient.invalidateQueries({
        queryKey: getUnreadNotificationCountQueryKey(),
      })
    }

    if (payload.type === "workflow.task") {
      void queryClient.invalidateQueries({
        queryKey: approvalQueryKeys.all,
      })
    }

    toast.add({
      title: incoming.title,
      description: incoming.description || undefined,
    })
  })
}
