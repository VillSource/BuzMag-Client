import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { LayersIcon, PlusIcon } from "lucide-react"
import {
  GroupFormModal,
  type GroupFormPayload,
} from "@/components/admin-console/identity/group-form-modal"
import { GroupMembersPanel } from "@/components/admin-console/identity/group-members-panel"
import { GroupsTable } from "@/components/admin-console/identity/groups-table"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
} from "@/components/admin-console/shared/admin-list-states"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminSearchBar } from "@/components/admin-console/shared/admin-search-bar"
import { Button } from "@/components/ui/button"
import type { useIdentityGroupMutations } from "@/hooks/use-identity-groups"
import type { IdentityGroup, IdentityRole } from "@/lib/identity/identity-api-parsers"

export function GroupsWorkspaceHeader({
  count,
  search,
  onSearchChange,
  onOpenCreate,
}: Readonly<{
  count: number
  search: string
  onSearchChange: (value: string) => void
  onOpenCreate: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.kae9629f4eb", { defaultValue: "Groups" })}
        description={_adminOrgT("adminConsole.text.k9a3386d1bf", {
          defaultValue: "Organize users into groups with shared role assignments.",
        })}
        count={count}
        action={
          <Button size="sm" onClick={onOpenCreate}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.kf9850c0b42", { defaultValue: "New group" })}
          </Button>
        }
      />
      <AdminSearchBar
        value={search}
        placeholder={_adminOrgT("adminConsole.text.ke3fa4ff662", {
          defaultValue: "Search groups...",
        })}
        onChange={onSearchChange}
        mobileAction={
          <Button
            type="button"
            size="icon"
            aria-label={_adminOrgT("adminConsole.text.kf9850c0b42", { defaultValue: "New group" })}
            onClick={onOpenCreate}
          >
            <PlusIcon />
          </Button>
        }
      />
    </>
  )
}

export function GroupsListRegion({
  isLoading,
  isError,
  groups,
  onRetry,
  onOpenCreate,
  onSelectGroup,
  onEditGroup,
  onRequestDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  groups: IdentityGroup[]
  onRetry: () => void
  onOpenCreate: () => void
  onSelectGroup: (group: IdentityGroup) => void
  onEditGroup: (group: IdentityGroup) => void
  onRequestDelete: (group: IdentityGroup) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <AdminListSkeleton />
  }
  if (isError) {
    return (
      <AdminErrorState
        title={_adminOrgT("adminConsole.text.k9791fbd899", {
          defaultValue: "Could not load groups",
        })}
        description={_adminOrgT("adminConsole.text.kbc5416a173", {
          defaultValue: "Check your permissions or try refreshing the groups list.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (groups.length === 0) {
    return (
      <AdminEmptyState
        icon={<LayersIcon />}
        title={_adminOrgT("adminConsole.text.k115fe0fac7", { defaultValue: "No groups found" })}
        description={_adminOrgT("adminConsole.text.kbaa228dc76", {
          defaultValue: "Create a group to manage shared roles and memberships.",
        })}
        action={
          <Button size="sm" onClick={onOpenCreate}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.kf9850c0b42", { defaultValue: "New group" })}
          </Button>
        }
      />
    )
  }
  return (
    <GroupsTable
      groups={groups}
      onSelectGroup={onSelectGroup}
      onEditGroup={onEditGroup}
      onRequestDelete={onRequestDelete}
    />
  )
}

export function GroupsOverlays({
  formOpen,
  editingGroup,
  selectedGroup,
  deleteTarget,
  roles,
  mutations,
  onFormOpenChange,
  onSaveGroup,
  onCloseMembers,
  onEditGroup,
  onCancelDelete,
  onConfirmDelete,
}: Readonly<{
  formOpen: boolean
  editingGroup: IdentityGroup | null
  selectedGroup: IdentityGroup | null
  deleteTarget: IdentityGroup | null
  roles: IdentityRole[]
  mutations: ReturnType<typeof useIdentityGroupMutations>
  onFormOpenChange: (open: boolean) => void
  onSaveGroup: (payload: GroupFormPayload) => Promise<unknown>
  onCloseMembers: () => void
  onEditGroup: (group: IdentityGroup) => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <GroupFormModal
        open={formOpen}
        editingGroup={editingGroup}
        roles={roles}
        isPending={mutations.isSavingGroup}
        onOpenChange={onFormOpenChange}
        onSubmit={onSaveGroup}
      />
      <GroupMembersPanel
        group={selectedGroup}
        isAddingMembers={mutations.isAddingMembers}
        isRemovingMember={mutations.isRemovingMember}
        onOpenChange={(open) => !open && onCloseMembers()}
        onEditGroup={onEditGroup}
        onAddMembers={(groupId, userIds) => mutations.addUsersToGroup(groupId, userIds)}
        onRemoveMember={(groupId, userId) => mutations.removeUserFromGroup(groupId, userId)}
      />
      <AdminDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("adminConsole.text.k1d6345ce6b", { defaultValue: "Delete group?" })}
        targetName={deleteTarget?.name ?? ""}
        description="will be removed. Members will lose roles inherited from this group."
        confirmLabel="Delete group"
        isPending={mutations.isDeletingGroup}
        onOpenChange={(open) => !open && onCancelDelete()}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}
