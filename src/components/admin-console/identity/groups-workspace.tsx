import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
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
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIdentityGroupMutations, useIdentityGroupsQuery } from "@/hooks/use-identity-groups"
import { useAllIdentityRolesQuery } from "@/hooks/use-identity-roles"
import type { IdentityGroup, IdentityRole } from "@/lib/identity/identity-api-parsers"

function GroupsListRegion({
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

function GroupsOverlays({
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

export function GroupsWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [search, setSearch] = React.useState("")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingGroup, setEditingGroup] = React.useState<IdentityGroup | null>(null)
  const [selectedGroupId, setSelectedGroupId] = React.useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<IdentityGroup | null>(null)

  const debouncedSearch = useDebouncedValue(search, 250)
  const groupsQuery = useIdentityGroupsQuery(debouncedSearch)
  const rolesQuery = useAllIdentityRolesQuery()
  const mutations = useIdentityGroupMutations()

  const selectedGroup = React.useMemo(
    () => groupsQuery.groups.find((g) => g.id === selectedGroupId) ?? null,
    [groupsQuery.groups, selectedGroupId]
  )

  const openCreateModal = () => {
    setEditingGroup(null)
    setFormOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    const targetId = deleteTarget.id
    try {
      await mutations.deleteGroup(targetId)
      setDeleteTarget(null)
      if (selectedGroupId === targetId) {
        setSelectedGroupId(null)
      }
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.kae9629f4eb", { defaultValue: "Groups" })}
        description={_adminOrgT("adminConsole.text.k9a3386d1bf", {
          defaultValue: "Organize users into groups with shared role assignments.",
        })}
        count={groupsQuery.groups.length}
        action={
          <Button size="sm" onClick={openCreateModal}>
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
        onChange={setSearch}
        mobileAction={
          <Button
            type="button"
            size="icon"
            aria-label={_adminOrgT("adminConsole.text.kf9850c0b42", { defaultValue: "New group" })}
            onClick={openCreateModal}
          >
            <PlusIcon />
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <GroupsListRegion
          isLoading={groupsQuery.isLoading}
          isError={groupsQuery.isError}
          groups={groupsQuery.groups}
          onRetry={() => void groupsQuery.refetch()}
          onOpenCreate={openCreateModal}
          onSelectGroup={(group) => setSelectedGroupId(group.id)}
          onEditGroup={(group) => {
            setEditingGroup(group)
            setFormOpen(true)
          }}
          onRequestDelete={setDeleteTarget}
        />
      </div>
      <GroupsOverlays
        formOpen={formOpen}
        editingGroup={editingGroup}
        selectedGroup={selectedGroup}
        deleteTarget={deleteTarget}
        roles={rolesQuery.roles}
        mutations={mutations}
        onFormOpenChange={setFormOpen}
        onSaveGroup={(payload) =>
          editingGroup
            ? mutations.updateGroup(editingGroup.id, payload)
            : mutations.createGroup(payload)
        }
        onCloseMembers={() => setSelectedGroupId(null)}
        onEditGroup={(group) => {
          setEditingGroup(group)
          setFormOpen(true)
        }}
        onCancelDelete={() => setDeleteTarget(null)}
        onConfirmDelete={() => void handleConfirmDelete()}
      />
    </div>
  )
}
