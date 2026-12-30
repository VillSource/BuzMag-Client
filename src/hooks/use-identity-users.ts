import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  getUserGroupsQueryKey,
  useGetUserGroups,
} from "@/api/generated/hooks/identity/useGetUserGroups"
import {
  getUserRolesQueryKey,
  useGetUserRoles,
} from "@/api/generated/hooks/identity/useGetUserRoles"
import { listUsersQueryKey } from "@/api/generated/hooks/identity/useListUsers"
import { searchUsersQueryKey, useSearchUsers } from "@/api/generated/hooks/identity/useSearchUsers"
import { useAdminConfirmEmail } from "@/api/generated/hooks/identity/useAdminConfirmEmail"
import { useAssignUserRoles } from "@/api/generated/hooks/identity/useAssignUserRoles"
import { useDeleteUser } from "@/api/generated/hooks/identity/useDeleteUser"
import { useRegisterUser } from "@/api/generated/hooks/identity/useRegisterUser"
import { useToggleUserStatus } from "@/api/generated/hooks/identity/useToggleUserStatus"
import type { RegisterUserCommand } from "@/api/generated/types/RegisterUserCommand"
import type { UserRoleDto } from "@/api/generated/types/UserRoleDto"
import { toast } from "@/components/ui/toast"
import {
  formatIdentityError,
  normalizeGroup,
  normalizeUserRoles,
  parsePagedUsers,
  type IdentityUser,
} from "@/lib/identity/identity-api-parsers"

export interface UserSearchFilters {
  pageNumber: number
  pageSize: number
  search: string
  statusFilter: "all" | "active" | "inactive"
  emailFilter: "all" | "verified" | "unverified"
  roleId: string
}

function buildUserSearchQuery(filters: UserSearchFilters) {
  return {
    PageNumber: filters.pageNumber,
    PageSize: filters.pageSize,
    Search: filters.search.trim() || undefined,
    IsActive: filters.statusFilter === "all" ? undefined : filters.statusFilter === "active",
    EmailConfirmed: filters.emailFilter === "all" ? undefined : filters.emailFilter === "verified",
    RoleId: filters.roleId === "all" ? undefined : filters.roleId,
  }
}

export function useIdentityUsersQuery(filters: UserSearchFilters) {
  const queryParams = React.useMemo(() => buildUserSearchQuery(filters), [filters])
  const query = useSearchUsers({ query: queryParams })
  const paged = React.useMemo(
    () => parsePagedUsers(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )

  return {
    ...query,
    paged,
  }
}

export function useIdentityUserDetailQueries(userId: string | null) {
  const enabled = Boolean(userId)
  const rolesQuery = useGetUserRoles({ path: { id: userId ?? "" } }, { query: { enabled } })
  const groupsQuery = useGetUserGroups({ path: { userId: userId ?? "" } }, { query: { enabled } })

  const roles = React.useMemo(() => normalizeUserRoles(rolesQuery.data), [rolesQuery.data])
  const groups = React.useMemo(
    () => (groupsQuery.data ?? []).map(normalizeGroup),
    [groupsQuery.data]
  )

  return {
    roles,
    groups,
    isLoadingRoles: rolesQuery.isLoading,
    isLoadingGroups: groupsQuery.isLoading,
    isRolesError: rolesQuery.isError,
    isGroupsError: groupsQuery.isError,
    refetchRoles: () => void rolesQuery.refetch(),
    refetchGroups: () => void groupsQuery.refetch(),
  }
}

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatIdentityError(error, fallback),
  })
}

function useUserAdminMutations(
  invalidateUserLists: () => void,
  queryClient: ReturnType<typeof useQueryClient>
) {
  const confirmEmailMutation = useAdminConfirmEmail({
    mutation: {
      onSuccess: () => {
        invalidateUserLists()
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.k86e753d528") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("adminConsole.toast.k2de4357c31"),
          err,
          i18n.t("adminConsole.toast.kb82013e835")
        ),
    },
  })

  const deleteMutation = useDeleteUser({
    mutation: {
      onSuccess: () => {
        invalidateUserLists()
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.kc7134d6795") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("adminConsole.toast.k64513b47d4"),
          err,
          i18n.t("adminConsole.toast.kb7c45a14d6")
        ),
    },
  })

  const assignRolesMutation = useAssignUserRoles({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateUserLists()
        void queryClient.invalidateQueries({
          queryKey: getUserRolesQueryKey({ path: { id: variables.path.id } }),
        })
        void queryClient.invalidateQueries({
          queryKey: getUserGroupsQueryKey({ path: { userId: variables.path.id } }),
        })
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.k17e2e878ef") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("adminConsole.toast.kf1ccadbcde"),
          err,
          i18n.t("adminConsole.toast.k38695a2898")
        ),
    },
  })

  return { confirmEmailMutation, deleteMutation, assignRolesMutation }
}

export function useIdentityUserMutations() {
  const queryClient = useQueryClient()

  const invalidateUserLists = React.useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: searchUsersQueryKey() })
    void queryClient.invalidateQueries({ queryKey: listUsersQueryKey() })
  }, [queryClient])

  const registerMutation = useRegisterUser({
    mutation: {
      onSuccess: () => {
        invalidateUserLists()
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.ke159a1be85") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("adminConsole.toast.k141331113e"),
          err,
          i18n.t("adminConsole.toast.kfc10c8d5a2")
        ),
    },
  })

  const toggleStatusMutation = useToggleUserStatus({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateUserLists()
        toast.add({
          type: "success",
          title: variables.body.activateUser
            ? i18n.t("adminConsole.toast.k8d6e8eecf5")
            : i18n.t("adminConsole.toast.k54121e8269"),
        })
      },
      onError: (err) =>
        notifyError(
          i18n.t("adminConsole.toast.ka24450dce2"),
          err,
          i18n.t("adminConsole.toast.ke8864bc4b5")
        ),
    },
  })

  const { confirmEmailMutation, deleteMutation, assignRolesMutation } = useUserAdminMutations(
    invalidateUserLists,
    queryClient
  )

  return {
    registerUser: (body: RegisterUserCommand) => registerMutation.mutateAsync({ body }),
    isRegistering: registerMutation.isPending,
    toggleUserStatus: (user: IdentityUser) =>
      toggleStatusMutation.mutateAsync({
        path: { id: user.id },
        body: { activateUser: !user.isActive, userId: user.id },
      }),
    isTogglingStatus: toggleStatusMutation.isPending,
    confirmUserEmail: (userId: string) =>
      confirmEmailMutation.mutateAsync({ path: { id: userId } }),
    isConfirmingEmail: confirmEmailMutation.isPending,
    deleteUser: (userId: string) => deleteMutation.mutateAsync({ path: { id: userId } }),
    isDeletingUser: deleteMutation.isPending,
    assignUserRoles: (userId: string, userRoles: UserRoleDto[]) =>
      assignRolesMutation.mutateAsync({
        path: { id: userId },
        body: { userId, userRoles },
      }),
    isAssigningRoles: assignRolesMutation.isPending,
  }
}
