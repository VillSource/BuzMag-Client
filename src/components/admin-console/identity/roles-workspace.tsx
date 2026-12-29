import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { LockIcon, PlusIcon } from "lucide-react"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
} from "@/components/admin-console/shared/admin-list-states"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchBar } from "@/components/admin-console/shared/admin-search-bar"
import { RoleFormModal } from "@/components/admin-console/identity/role-form-modal"
import { RolePermissionsPanel } from "@/components/admin-console/identity/role-permissions-panel"
import { RolesTable } from "@/components/admin-console/identity/roles-table"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIdentityRoleMutations, useIdentityRolesQuery } from "@/hooks/use-identity-roles"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

const PAGE_SIZE = 10

function RolesListRegion({
  isLoading,
  isError,
  roles,
  onRetry,
  onOpenCreate,
  onManagePermissions,
  onEditRole,
  onRequestDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  roles: IdentityRole[]
  onRetry: () => void
  onOpenCreate: () => void
  onManagePermissions: (role: IdentityRole) => void
  onEditRole: (role: IdentityRole) => void
  onRequestDelete: (role: IdentityRole) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <AdminListSkeleton />
  }
  if (isError) {
    return (
      <AdminErrorState
        title={_adminOrgT("adminConsole.text.k14ee812780", {
          defaultValue: "Could not load roles",
        })}
        description={_adminOrgT("adminConsole.text.k7d0e6b0a38", {
          defaultValue: "Check your permissions or try refreshing the roles list.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (roles.length === 0) {
    return (
      <AdminEmptyState
        icon={<LockIcon />}
        title={_adminOrgT("adminConsole.text.k951aa1fc6b", { defaultValue: "No roles found" })}
        description={_adminOrgT("adminConsole.text.ke1d8fd791e", {
          defaultValue: "Create a role to start assigning permissions.",
        })}
        action={
          <Button size="sm" onClick={onOpenCreate}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.k165fb5e1e3", { defaultValue: "New role" })}
          </Button>
        }
      />
    )
  }
  return (
    <RolesTable
      roles={roles}
      onManagePermissions={onManagePermissions}
      onEditRole={onEditRole}
      onRequestDelete={onRequestDelete}
    />
  )
}

function RolesOverlays({
  formOpen,
  editingRole,
  permissionsRole,
  deleteTarget,
  mutations,
  onFormOpenChange,
  onClosePermissions,
  onCancelDelete,
  onConfirmDelete,
}: Readonly<{
  formOpen: boolean
  editingRole: IdentityRole | null
  permissionsRole: IdentityRole | null
  deleteTarget: IdentityRole | null
  mutations: ReturnType<typeof useIdentityRoleMutations>
  onFormOpenChange: (open: boolean) => void
  onClosePermissions: () => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <RoleFormModal
        open={formOpen}
        editingRole={editingRole}
        isPending={mutations.isSavingRole}
        onOpenChange={onFormOpenChange}
        onSubmit={(payload) => mutations.saveRole(payload)}
      />
      <RolePermissionsPanel
        role={permissionsRole}
        isSaving={mutations.isUpdatingPermissions}
        onOpenChange={(open) => !open && onClosePermissions()}
        onSavePermissions={(roleId, permissions) =>
          mutations.updateRolePermissions(roleId, permissions)
        }
      />
      <AdminDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("adminConsole.text.k1b1b2e3af3", { defaultValue: "Delete role?" })}
        targetName={deleteTarget?.name ?? ""}
        description="will be permanently removed and detached from assigned users."
        confirmLabel="Delete role"
        isPending={mutations.isDeletingRole}
        onOpenChange={(open) => !open && onCancelDelete()}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}

export function RolesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
    if (!deleteTarget) {
      return
    }
    const targetId = deleteTarget.id
    try {
      await mutations.deleteRole(targetId)
      setDeleteTarget(null)
      if (permissionsRoleId === targetId) {
        setPermissionsRoleId(null)
      }
      if (rolesQuery.paged.items.length === 1 && pageNumber > 1) {
        setPageNumber((prev) => prev - 1)
      }
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.k47dcc27d6e", { defaultValue: "Roles" })}
        description={_adminOrgT("adminConsole.text.k1a8949b96c", {
          defaultValue: "Define tenant roles and configure permission policies.",
        })}
        count={rolesQuery.paged.totalCount}
        action={
          <Button size="sm" onClick={openCreateModal}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.k165fb5e1e3", { defaultValue: "New role" })}
          </Button>
        }
      />
      <AdminSearchBar
        value={search}
        placeholder={_adminOrgT("adminConsole.text.k0167ccd1f1", {
          defaultValue: "Search roles...",
        })}
        onChange={(value) => {
          setSearch(value)
          setPageNumber(1)
        }}
        mobileAction={
          <Button
            type="button"
            size="icon"
            aria-label={_adminOrgT("adminConsole.text.k165fb5e1e3", { defaultValue: "New role" })}
            onClick={openCreateModal}
          >
            <PlusIcon />
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <RolesListRegion
          isLoading={rolesQuery.isLoading}
          isError={rolesQuery.isError}
          roles={rolesQuery.paged.items}
          onRetry={() => void rolesQuery.refetch()}
          onOpenCreate={openCreateModal}
          onManagePermissions={(role) => setPermissionsRoleId(role.id)}
          onEditRole={(role) => {
            setEditingRole(role)
            setFormOpen(true)
          }}
          onRequestDelete={setDeleteTarget}
        />
      </div>
      <AdminPagination
        pageNumber={rolesQuery.paged.pageNumber}
        totalPages={rolesQuery.paged.totalPages}
        totalCount={rolesQuery.paged.totalCount}
        itemLabel="roles"
        hasPrevious={rolesQuery.paged.hasPrevious}
        hasNext={rolesQuery.paged.hasNext}
        onPageChange={setPageNumber}
      />
      <RolesOverlays
        formOpen={formOpen}
        editingRole={editingRole}
        permissionsRole={permissionsRole}
        deleteTarget={deleteTarget}
        mutations={mutations}
        onFormOpenChange={setFormOpen}
        onClosePermissions={() => setPermissionsRoleId(null)}
        onCancelDelete={() => setDeleteTarget(null)}
        onConfirmDelete={() => void handleConfirmDelete()}
      />
    </div>
  )
}
