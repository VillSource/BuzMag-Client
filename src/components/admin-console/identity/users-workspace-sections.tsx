import { PlusIcon, UsersIcon } from "lucide-react"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
} from "@/components/admin-console/shared/admin-list-states"
import { UserCreateModal } from "@/components/admin-console/identity/user-create-modal"
import { UserDetailPanel } from "@/components/admin-console/identity/user-detail-panel"
import { UsersTable } from "@/components/admin-console/identity/users-table"
import { Button } from "@/components/ui/button"
import type { useIdentityUserMutations } from "@/hooks/use-identity-users"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"

export function UsersListRegion({
  isLoading,
  isError,
  users,
  onRetry,
  onOpenCreate,
  onSelectUser,
  onToggleStatus,
  onConfirmEmail,
  onRequestDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  users: IdentityUser[]
  onRetry: () => void
  onOpenCreate: () => void
  onSelectUser: (user: IdentityUser) => void
  onToggleStatus: (user: IdentityUser) => void
  onConfirmEmail: (userId: string) => void
  onRequestDelete: (user: IdentityUser) => void
}>) {
  if (isLoading) {
    return <AdminListSkeleton />
  }
  if (isError) {
    return (
      <AdminErrorState
        title="Could not load users"
        description="Check your permissions or try refreshing the user directory."
        onRetry={onRetry}
      />
    )
  }
  if (users.length === 0) {
    return (
      <AdminEmptyState
        icon={<UsersIcon />}
        title="No users found"
        description="Try adjusting your search filters or create a new user."
        action={
          <Button size="sm" onClick={onOpenCreate}>
            <PlusIcon />
            Add user
          </Button>
        }
      />
    )
  }
  return (
    <UsersTable
      users={users}
      onSelectUser={onSelectUser}
      onToggleStatus={onToggleStatus}
      onConfirmEmail={onConfirmEmail}
      onRequestDelete={onRequestDelete}
    />
  )
}

export function UsersOverlays({
  createOpen,
  selectedUser,
  deleteTarget,
  mutations,
  onCreateOpenChange,
  onCloseDetail,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: Readonly<{
  createOpen: boolean
  selectedUser: IdentityUser | null
  deleteTarget: IdentityUser | null
  mutations: ReturnType<typeof useIdentityUserMutations>
  onCreateOpenChange: (open: boolean) => void
  onCloseDetail: () => void
  onRequestDelete: (user: IdentityUser) => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}>) {
  return (
    <>
      <UserCreateModal
        open={createOpen}
        isPending={mutations.isRegistering}
        onOpenChange={onCreateOpenChange}
        onSubmit={async (payload) => {
          await mutations.registerUser(payload)
        }}
      />
      <UserDetailPanel
        user={selectedUser}
        isTogglingStatus={mutations.isTogglingStatus}
        isConfirmingEmail={mutations.isConfirmingEmail}
        isAssigningRoles={mutations.isAssigningRoles}
        onOpenChange={(open) => !open && onCloseDetail()}
        onToggleStatus={(user) => void mutations.toggleUserStatus(user)}
        onConfirmEmail={(id) => void mutations.confirmUserEmail(id)}
        onSaveRoles={(userId, roles) => mutations.assignUserRoles(userId, roles)}
        onRequestDelete={onRequestDelete}
      />
      <AdminDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete user?"
        targetName={deleteTarget?.fullName ?? ""}
        description="will be permanently removed from this tenant."
        confirmLabel="Delete user"
        isPending={mutations.isDeletingUser}
        onOpenChange={(open) => !open && onCancelDelete()}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}
