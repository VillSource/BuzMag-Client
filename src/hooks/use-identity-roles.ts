import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useCreateOrUpdateRole } from "@/api/generated/hooks/identity/useCreateOrUpdateRole"
import { useDeleteRole } from "@/api/generated/hooks/identity/useDeleteRole"
import { useGetPermissionCatalog } from "@/api/generated/hooks/identity/useGetPermissionCatalog"
import {
  getRolePermissionsQueryKey,
  useGetRolePermissions,
} from "@/api/generated/hooks/identity/useGetRolePermissions"
import { listRolesQueryKey, useListRoles } from "@/api/generated/hooks/identity/useListRoles"
import { useUpdateRolePermissions } from "@/api/generated/hooks/identity/useUpdateRolePermissions"
import type { UpsertRoleCommand } from "@/api/generated/types/UpsertRoleCommand"
import { toast } from "@/components/ui/toast"
import {
  formatIdentityError,
  normalizeRole,
  parsePagedRoles,
} from "@/lib/identity/identity-api-parsers"

export interface RoleSearchFilters {
  pageNumber: number
  pageSize: number
  search: string
}

export function useIdentityRolesQuery(filters: RoleSearchFilters) {
  const query = useListRoles({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Search: filters.search.trim() || undefined,
    },
  })

  const paged = React.useMemo(
    () => parsePagedRoles(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )

  return {
    ...query,
    paged,
  }
}

export function useAllIdentityRolesQuery() {
  const query = useListRoles({
    query: { PageNumber: 1, PageSize: 100 },
  })
  const roles = React.useMemo(
    () => (query.data?.items ?? []).map(normalizeRole).filter((r) => r.id.length > 0),
    [query.data]
  )
  return {
    ...query,
    roles,
  }
}

export function useRolePermissionsDetail(roleId: string | null) {
  const enabled = Boolean(roleId)
  const roleQuery = useGetRolePermissions({ path: { id: roleId ?? "" } }, { query: { enabled } })
  const catalogQuery = useGetPermissionCatalog({
    query: { enabled, staleTime: 5 * 60 * 1000 },
  })

  const role = React.useMemo(
    () => (roleQuery.data ? normalizeRole(roleQuery.data) : null),
    [roleQuery.data]
  )

  return {
    role,
    catalog: catalogQuery.data ?? [],
    isLoading: roleQuery.isLoading || catalogQuery.isLoading,
    isError: roleQuery.isError || catalogQuery.isError,
    refetch: () => {
      void roleQuery.refetch()
      void catalogQuery.refetch()
    },
  }
}

function notifyRoleError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatIdentityError(error, fallback),
  })
}

export function useIdentityRoleMutations() {
  const queryClient = useQueryClient()

  const invalidateRoles = React.useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: listRolesQueryKey() })
  }, [queryClient])

  const upsertMutation = useCreateOrUpdateRole({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateRoles()
        toast.add({
          type: "success",
          title: variables.body.id
            ? i18n.t("adminConsole.toast.ke6f6a17db7")
            : i18n.t("adminConsole.toast.ka28633a43c"),
        })
      },
      onError: (err) =>
        notifyRoleError(
          i18n.t("adminConsole.toast.kc7609304f8"),
          err,
          i18n.t("adminConsole.toast.k6296e59c0c")
        ),
    },
  })

  const deleteMutation = useDeleteRole({
    mutation: {
      onSuccess: () => {
        invalidateRoles()
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.kd282247c19") })
      },
      onError: (err) =>
        notifyRoleError(
          i18n.t("adminConsole.toast.k64513b47d4"),
          err,
          i18n.t("adminConsole.toast.k9563923b5b")
        ),
    },
  })

  const permissionsMutation = useUpdateRolePermissions({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateRoles()
        void queryClient.invalidateQueries({
          queryKey: getRolePermissionsQueryKey({ path: { id: variables.path.id } }),
        })
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.k1e99c04657") })
      },
      onError: (err) =>
        notifyRoleError(
          i18n.t("adminConsole.toast.k3422c874d2"),
          err,
          i18n.t("adminConsole.toast.k88f42059df")
        ),
    },
  })

  return {
    saveRole: (body: UpsertRoleCommand) => upsertMutation.mutateAsync({ body }),
    isSavingRole: upsertMutation.isPending,
    deleteRole: (id: string) => deleteMutation.mutateAsync({ path: { id } }),
    isDeletingRole: deleteMutation.isPending,
    updateRolePermissions: (roleId: string, permissions: string[]) =>
      permissionsMutation.mutateAsync({
        path: { id: roleId },
        body: { roleId, permissions },
      }),
    isUpdatingPermissions: permissionsMutation.isPending,
  }
}
