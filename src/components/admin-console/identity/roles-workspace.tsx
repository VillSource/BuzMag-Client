import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import {
  RolesListRegion,
  RolesOverlays,
} from "@/components/admin-console/identity/roles-workspace-sections"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchBar } from "@/components/admin-console/shared/admin-search-bar"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIdentityRoleMutations, useIdentityRolesQuery } from "@/hooks/use-identity-roles"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

const PAGE_SIZE = 10

function useRolesWorkspaceState() {
  const [search, setSearch] = React.useState("")
  const [pageNumber, setPageNumber] = React.useState(1)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingRole, setEditingRole] = React.useState<IdentityRole | null>(null)
  const [permissionsRoleId, setPermissionsRoleId] = React.useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<IdentityRole | null>(null)

  const debouncedSearch = useDebouncedValue(search, 250)
  const rolesQuery = useIdentityRolesQuery({
    pageNumber,
    pageSize: PAGE_SIZE,
    search: debouncedSearch,
  })
  const mutations = useIdentityRoleMutations()

  const permissionsRole = React.useMemo(
    () => rolesQuery.paged.items.find((r) => r.id === permissionsRoleId) ?? null,
    [permissionsRoleId, rolesQuery.paged.items]
  )

  const openCreateModal = () => {
    setEditingRole(null)
    setFormOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    try {
      await mutations.deleteRole(targetId)
      setDeleteTarget(null)
      if (permissionsRoleId === targetId) setPermissionsRoleId(null)
      if (rolesQuery.paged.items.length === 1 && pageNumber > 1) {
        setPageNumber((prev) => prev - 1)
      }
    } catch {
      // Handled by mutation toast.
    }
  }

  return {
    search,
    setSearch,
    setPageNumber,
    formOpen,
    setFormOpen,
    editingRole,
    setEditingRole,
    setPermissionsRoleId,
    deleteTarget,
    setDeleteTarget,
    rolesQuery,
    mutations,
    permissionsRole,
    openCreateModal,
    handleConfirmDelete,
  }
}

export function RolesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const s = useRolesWorkspaceState()

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.k47dcc27d6e", { defaultValue: "Roles" })}
        description={_adminOrgT("adminConsole.text.k1a8949b96c", {
          defaultValue: "Define tenant roles and configure permission policies.",
        })}
        count={s.rolesQuery.paged.totalCount}
        action={
          <Button size="sm" onClick={s.openCreateModal}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.k165fb5e1e3", { defaultValue: "New role" })}
          </Button>
        }
      />
      <AdminSearchBar
        value={s.search}
        placeholder={_adminOrgT("adminConsole.text.k0167ccd1f1", {
          defaultValue: "Search roles...",
        })}
        onChange={(value) => {
          s.setSearch(value)
          s.setPageNumber(1)
        }}
        mobileAction={
          <Button
            type="button"
            size="icon"
            aria-label={_adminOrgT("adminConsole.text.k165fb5e1e3", { defaultValue: "New role" })}
            onClick={s.openCreateModal}
          >
            <PlusIcon />
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <RolesListRegion
          isLoading={s.rolesQuery.isLoading}
          isError={s.rolesQuery.isError}
          roles={s.rolesQuery.paged.items}
          onRetry={() => void s.rolesQuery.refetch()}
          onOpenCreate={s.openCreateModal}
          onManagePermissions={(role) => s.setPermissionsRoleId(role.id)}
          onEditRole={(role) => {
            s.setEditingRole(role)
            s.setFormOpen(true)
          }}
          onRequestDelete={s.setDeleteTarget}
        />
      </div>
      <AdminPagination
        pageNumber={s.rolesQuery.paged.pageNumber}
        totalPages={s.rolesQuery.paged.totalPages}
        totalCount={s.rolesQuery.paged.totalCount}
        itemLabel={_adminOrgT("adminUi.identity.roles.paginationLabel")}
        hasPrevious={s.rolesQuery.paged.hasPrevious}
        hasNext={s.rolesQuery.paged.hasNext}
        onPageChange={s.setPageNumber}
      />
      <RolesOverlays
        formOpen={s.formOpen}
        editingRole={s.editingRole}
        permissionsRole={s.permissionsRole}
        deleteTarget={s.deleteTarget}
        mutations={s.mutations}
        onFormOpenChange={s.setFormOpen}
        onClosePermissions={() => s.setPermissionsRoleId(null)}
        onCancelDelete={() => s.setDeleteTarget(null)}
        onConfirmDelete={() => void s.handleConfirmDelete()}
      />
    </div>
  )
}
