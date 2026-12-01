import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { shellAdapter } from "@/adapters"

export const shellQueryKeys = {
  bootstrap: ["shell", "bootstrap"] as const,
  notifications: ["shell", "notifications"] as const,
}

export function useShellBootstrapQuery() {
  return useQuery({
    queryKey: shellQueryKeys.bootstrap,
    queryFn: () => shellAdapter.getBootstrapData(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: shellQueryKeys.notifications,
    queryFn: () => shellAdapter.getNotifications(),
  })
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (notificationId: string) =>
      shellAdapter.markNotificationRead(notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: shellQueryKeys.notifications,
      })
    },
  })
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => shellAdapter.markAllNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: shellQueryKeys.notifications,
      })
    },
  })
}
