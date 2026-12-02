import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useAdminRevokeAllSessions } from "@/api/generated/hooks/identity/useAdminRevokeAllSessions"
import { useAdminRevokeSession } from "@/api/generated/hooks/identity/useAdminRevokeSession"
import {
  getTenantSessionsQueryKey,
  useGetTenantSessions,
} from "@/api/generated/hooks/identity/useGetTenantSessions"
import {
  getUserSessionsQueryKey,
  useGetUserSessions,
} from "@/api/generated/hooks/identity/useGetUserSessions"
import { toast } from "@/components/ui/toast"
import { formatIdentityError } from "@/lib/identity/identity-api-parsers"
import {
  normalizeSession,
  parsePagedSessions,
} from "@/lib/identity/session-api-parsers"

export interface SessionSearchFilters {
  pageNumber: number
  pageSize: number
  search: string
  includeInactive: boolean
}

export function useTenantSessionsQuery(filters: SessionSearchFilters) {
  const query = useGetTenantSessions({
    query: {
      pageNumber: filters.pageNumber,
      pageSize: filters.pageSize,
      search: filters.search.trim() || undefined,
      includeInactive: filters.includeInactive,
    },
  })

  const paged = React.useMemo(
    () => parsePagedSessions(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )

  return {
    ...query,
    paged,
  }
}

export function useUserSessionsDetailQuery(userId: string | null) {
  const enabled = Boolean(userId)
  const query = useGetUserSessions(
    { path: { userId: userId ?? "" } },
    { query: { enabled } }
  )

  const sessions = React.useMemo(
    () => (query.data ?? []).map(normalizeSession).filter((s) => s.id.length > 0),
    [query.data]
  )

  return {
    sessions,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: () => void query.refetch(),
  }
}

function notifySessionError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatIdentityError(error, fallback),
  })
}

export function useIdentitySessionMutations() {
  const queryClient = useQueryClient()

  const invalidateSessions = React.useCallback(
    (userId?: string | null) => {
      void queryClient.invalidateQueries({ queryKey: getTenantSessionsQueryKey() })
      if (userId) {
        void queryClient.invalidateQueries({
          queryKey: getUserSessionsQueryKey({ path: { userId } }),
        })
      }
    },
    [queryClient]
  )

  const revokeOneMutation = useAdminRevokeSession({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateSessions(variables.path.userId)
        toast.add({ type: "success", title: "Session revoked" })
      },
      onError: (err) =>
        notifySessionError("Revoke failed", err, "Could not revoke session."),
    },
  })

  const revokeAllMutation = useAdminRevokeAllSessions({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateSessions(variables.path.userId)
        toast.add({ type: "success", title: "All user sessions revoked" })
      },
      onError: (err) =>
        notifySessionError(
          "Revoke all failed",
          err,
          "Could not revoke all user sessions."
        ),
    },
  })

  return {
    revokeSession: (userId: string, sessionId: string) =>
      revokeOneMutation.mutateAsync({ path: { userId, sessionId } }),
    isRevokingSession: revokeOneMutation.isPending,
    revokeAllUserSessions: (userId: string, reason?: string | null) =>
      revokeAllMutation.mutateAsync({
        path: { userId },
        body: { userId, reason: reason?.trim() || null },
      }),
    isRevokingAll: revokeAllMutation.isPending,
  }
}
