import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { LockIcon, PlusIcon } from "lucide-react"
import { RoleFormModal } from "@/components/admin-console/identity/role-form-modal"
import { RolePermissionsPanel } from "@/components/admin-console/identity/role-permissions-panel"
import { RolesTable } from "@/components/admin-console/identity/roles-table"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
} from "@/components/admin-console/shared/admin-list-states"
import { Button } from "@/components/ui/button"
import type { useIdentityRoleMutations } from "@/hooks/use-identity-roles"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

export function RolesListRegion({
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

export function RolesOverlays({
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
