import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useAddUsersToGroup } from "@/api/generated/hooks/identity/useAddUsersToGroup"
import { useCreateGroup } from "@/api/generated/hooks/identity/useCreateGroup"
import { useDeleteGroup } from "@/api/generated/hooks/identity/useDeleteGroup"
import {
  getGroupByIdQueryKey,
  useGetGroupById,
} from "@/api/generated/hooks/identity/useGetGroupById"
import {
  getGroupMembersQueryKey,
  useGetGroupMembers,
} from "@/api/generated/hooks/identity/useGetGroupMembers"
import { listGroupsQueryKey, useListGroups } from "@/api/generated/hooks/identity/useListGroups"
import { useRemoveUserFromGroup } from "@/api/generated/hooks/identity/useRemoveUserFromGroup"
import { useUpdateGroup } from "@/api/generated/hooks/identity/useUpdateGroup"
import type { CreateGroupCommand } from "@/api/generated/types/CreateGroupCommand"
import type { UpdateGroupRequest } from "@/api/generated/types/UpdateGroupRequest"
import { toast } from "@/components/ui/toast"
import {
  formatIdentityError,
  normalizeGroup,
  normalizeGroupMember,
} from "@/lib/identity/identity-api-parsers"

export function useIdentityGroupsQuery(search: string) {
  const query = useListGroups({
    query: { search: search.trim() || undefined },
  })
  const groups = React.useMemo(
    () => (query.data ?? []).map(normalizeGroup).filter((g) => g.id.length > 0),
    [query.data]
  )

  return {
    ...query,
    groups,
  }
}

export function useIdentityGroupDetail(groupId: string | null) {
  const enabled = Boolean(groupId)
  const groupQuery = useGetGroupById({ path: { id: groupId ?? "" } }, { query: { enabled } })
  const membersQuery = useGetGroupMembers(
    { path: { groupId: groupId ?? "" } },
    { query: { enabled } }
  )

  const group = React.useMemo(
    () => (groupQuery.data ? normalizeGroup(groupQuery.data) : null),
    [groupQuery.data]
  )
  const members = React.useMemo(
    () => (membersQuery.data ?? []).map(normalizeGroupMember).filter((m) => m.userId.length > 0),
    [membersQuery.data]
  )

  return {
    group,
    members,
    isLoadingGroup: groupQuery.isLoading,
    isLoadingMembers: membersQuery.isLoading,
    isMembersError: membersQuery.isError,
    refetchMembers: () => void membersQuery.refetch(),
  }
}

function notifyGroupError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatIdentityError(error, fallback),
  })
}

function useGroupMembershipMutations(invalidateGroupDetail: (groupId: string) => void) {
  const addMembersMutation = useAddUsersToGroup({
    mutation: {
      onSuccess: (res, variables) => {
        invalidateGroupDetail(variables.path.groupId)
        const added = Number(res.addedCount)
        const skipped = res.alreadyMemberUserIds?.length ?? 0
        const description =
          skipped > 0 ? i18n.t("adminConsole.toast.alreadyMembers", { count: skipped }) : undefined
        toast.add({
          type: "success",
          title: i18n.t("adminConsole.toast.membersAdded", { count: added }),
          description,
        })
      },
      onError: (err) =>
        notifyGroupError(
          i18n.t("adminConsole.toast.k2535fb8507"),
          err,
          i18n.t("adminConsole.toast.k4ae933f278")
        ),
    },
  })

  const removeMemberMutation = useRemoveUserFromGroup({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateGroupDetail(variables.path.groupId)
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.k1666974ad2") })
      },
      onError: (err) =>
        notifyGroupError(
          i18n.t("adminConsole.toast.kdebe01de25"),
          err,
          i18n.t("adminConsole.toast.k69b15edfd4")
        ),
    },
  })

  return { addMembersMutation, removeMemberMutation }
}

export function useIdentityGroupMutations() {
  const queryClient = useQueryClient()

  const invalidateGroupLists = React.useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: listGroupsQueryKey() })
  }, [queryClient])

  const invalidateGroupDetail = React.useCallback(
    (groupId: string) => {
      invalidateGroupLists()
      void queryClient.invalidateQueries({
        queryKey: getGroupByIdQueryKey({ path: { id: groupId } }),
      })
      void queryClient.invalidateQueries({
        queryKey: getGroupMembersQueryKey({ path: { groupId } }),
      })
    },
    [invalidateGroupLists, queryClient]
  )

  const createMutation = useCreateGroup({
    mutation: {
      onSuccess: () => {
        invalidateGroupLists()
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.ka72534ec04") })
      },
      onError: (err) =>
        notifyGroupError(
          i18n.t("adminConsole.toast.ka970a9afb6"),
          err,
          i18n.t("adminConsole.toast.kd93e52cbeb")
        ),
    },
  })

  const updateMutation = useUpdateGroup({
    mutation: {
      onSuccess: (_, variables) => {
        invalidateGroupDetail(variables.path.id)
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.kc13e7905dd") })
      },
      onError: (err) =>
        notifyGroupError(
          i18n.t("adminConsole.toast.k19d5b328f4"),
          err,
          i18n.t("adminConsole.toast.k97d901f535")
        ),
    },
  })

  const deleteMutation = useDeleteGroup({
    mutation: {
      onSuccess: () => {
        invalidateGroupLists()
        toast.add({ type: "success", title: i18n.t("adminConsole.toast.k0420357dbb") })
      },
      onError: (err) =>
        notifyGroupError(
          i18n.t("adminConsole.toast.k64513b47d4"),
          err,
          i18n.t("adminConsole.toast.kfed2c93684")
        ),
    },
  })

  const { addMembersMutation, removeMemberMutation } =
    useGroupMembershipMutations(invalidateGroupDetail)

  return {
    createGroup: (body: CreateGroupCommand) => createMutation.mutateAsync({ body }),
    updateGroup: (id: string, body: UpdateGroupRequest) =>
      updateMutation.mutateAsync({ path: { id }, body }),
    isSavingGroup: createMutation.isPending || updateMutation.isPending,
    deleteGroup: (id: string) => deleteMutation.mutateAsync({ path: { id } }),
    isDeletingGroup: deleteMutation.isPending,
    addUsersToGroup: (groupId: string, userIds: string[]) =>
      addMembersMutation.mutateAsync({ path: { groupId }, body: { userIds } }),
    isAddingMembers: addMembersMutation.isPending,
    removeUserFromGroup: (groupId: string, userId: string) =>
      removeMemberMutation.mutateAsync({ path: { groupId, userId } }),
    isRemovingMember: removeMemberMutation.isPending,
  }
}
