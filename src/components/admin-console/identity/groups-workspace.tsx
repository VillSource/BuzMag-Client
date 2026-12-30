import * as React from "react"
import {
  GroupsListRegion,
  GroupsOverlays,
  GroupsWorkspaceHeader,
} from "@/components/admin-console/identity/groups-workspace-parts"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIdentityGroupMutations, useIdentityGroupsQuery } from "@/hooks/use-identity-groups"
import { useAllIdentityRolesQuery } from "@/hooks/use-identity-roles"
import type { IdentityGroup } from "@/lib/identity/identity-api-parsers"

export function GroupsWorkspace() {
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

  const openEditModal = (group: IdentityGroup) => {
    setEditingGroup(group)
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
      <GroupsWorkspaceHeader
        count={groupsQuery.groups.length}
        search={search}
        onSearchChange={setSearch}
        onOpenCreate={openCreateModal}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <GroupsListRegion
          isLoading={groupsQuery.isLoading}
          isError={groupsQuery.isError}
          groups={groupsQuery.groups}
          onRetry={() => void groupsQuery.refetch()}
          onOpenCreate={openCreateModal}
          onSelectGroup={(group) => setSelectedGroupId(group.id)}
          onEditGroup={openEditModal}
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
        onEditGroup={openEditModal}
        onCancelDelete={() => setDeleteTarget(null)}
        onConfirmDelete={() => void handleConfirmDelete()}
      />
    </div>
  )
}
