import { useQuery } from "@tanstack/react-query"
import { shellAdapter } from "@/adapters"
import {
  useMarkAllNotificationsAsReadMutation,
  useMarkSingleNotificationReadMutation,
  useNotificationsListQuery,
  useUnreadNotificationCountQuery,
} from "@/hooks/use-notifications-queries"

export const shellQueryKeys = {
  bootstrap: ["shell", "bootstrap"] as const,
}

export function useShellBootstrapQuery() {
  return useQuery({
    queryKey: shellQueryKeys.bootstrap,
    queryFn: () => shellAdapter.getBootstrapData(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useNotificationsQuery() {
  return useNotificationsListQuery()
}

export function useUnreadNotificationsCountQuery() {
  return useUnreadNotificationCountQuery()
}

export function useMarkNotificationReadMutation() {
  const mutation = useMarkSingleNotificationReadMutation()
  return {
    ...mutation,
    mutate: (notificationId: string) => {
      mutation.mutate({ path: { id: notificationId } })
    },
  }
}

export function useMarkAllNotificationsReadMutation() {
  const mutation = useMarkAllNotificationsAsReadMutation()
  return {
    ...mutation,
    mutate: () => {
      mutation.mutate(undefined)
    },
  }
}
