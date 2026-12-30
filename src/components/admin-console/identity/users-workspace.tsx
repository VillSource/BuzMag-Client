import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { UsersToolbar } from "@/components/admin-console/identity/users-toolbar"
import {
  UsersListRegion,
  UsersOverlays,
} from "@/components/admin-console/identity/users-workspace-sections"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useAllIdentityRolesQuery } from "@/hooks/use-identity-roles"
import {
  useIdentityUserMutations,
  useIdentityUsersQuery,
  type UserSearchFilters,
} from "@/hooks/use-identity-users"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"

const INITIAL_FILTERS: UserSearchFilters = {
  pageNumber: 1,
  pageSize: 10,
  search: "",
  statusFilter: "all",
  emailFilter: "all",
  roleId: "all",
}

export function UsersWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [filters, setFilters] = React.useState<UserSearchFilters>(INITIAL_FILTERS)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [selectedUserId, setSelectedUserId] = React.useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<IdentityUser | null>(null)

  const debouncedSearch = useDebouncedValue(filters.search, 250)
  const rolesQuery = useAllIdentityRolesQuery()
  const usersQuery = useIdentityUsersQuery({ ...filters, search: debouncedSearch })
  const mutations = useIdentityUserMutations()

  const selectedUser = React.useMemo(
    () => usersQuery.paged.items.find((u) => u.id === selectedUserId) ?? null,
    [selectedUserId, usersQuery.paged.items]
  )

  const updateFilter = <K extends keyof UserSearchFilters>(key: K, value: UserSearchFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value, pageNumber: 1 }))
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    const targetId = deleteTarget.id
    try {
      await mutations.deleteUser(targetId)
      setDeleteTarget(null)
      if (selectedUserId === targetId) {
        setSelectedUserId(null)
      }
      if (usersQuery.paged.items.length === 1 && filters.pageNumber > 1) {
        setFilters((prev) => ({ ...prev, pageNumber: prev.pageNumber - 1 }))
      }
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.k57f2b181d0", { defaultValue: "Users" })}
        description={_adminOrgT("adminConsole.text.k73f0e2d9df", {
          defaultValue: "Manage tenant accounts, verification status, and role assignments.",
        })}
        count={usersQuery.paged.totalCount}
        action={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.kf347a8ddd2", { defaultValue: "Add user" })}
          </Button>
        }
      />
      <UsersToolbar
        search={filters.search}
        statusFilter={filters.statusFilter}
        emailFilter={filters.emailFilter}
        roleId={filters.roleId}
        roles={rolesQuery.roles}
        onSearchChange={(v) => updateFilter("search", v)}
        onStatusChange={(v) => updateFilter("statusFilter", v)}
        onEmailChange={(v) => updateFilter("emailFilter", v)}
        onRoleChange={(v) => updateFilter("roleId", v)}
        onResetFilters={() => setFilters(INITIAL_FILTERS)}
        onOpenCreate={() => setCreateOpen(true)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <UsersListRegion
          isLoading={usersQuery.isLoading}
          isError={usersQuery.isError}
          users={usersQuery.paged.items}
          onRetry={() => void usersQuery.refetch()}
          onOpenCreate={() => setCreateOpen(true)}
          onSelectUser={(user) => setSelectedUserId(user.id)}
          onToggleStatus={(user) => void mutations.toggleUserStatus(user)}
          onConfirmEmail={(id) => void mutations.confirmUserEmail(id)}
          onRequestDelete={setDeleteTarget}
        />
      </div>
      <AdminPagination
        pageNumber={usersQuery.paged.pageNumber}
        totalPages={usersQuery.paged.totalPages}
        totalCount={usersQuery.paged.totalCount}
        itemLabel={_adminOrgT("adminUi.identity.users.paginationLabel")}
        hasPrevious={usersQuery.paged.hasPrevious}
        hasNext={usersQuery.paged.hasNext}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, pageNumber: page }))}
      />
      <UsersOverlays
        createOpen={createOpen}
        selectedUser={selectedUser}
        deleteTarget={deleteTarget}
        mutations={mutations}
        onCreateOpenChange={setCreateOpen}
        onCloseDetail={() => setSelectedUserId(null)}
        onRequestDelete={setDeleteTarget}
        onCancelDelete={() => setDeleteTarget(null)}
        onConfirmDelete={() => void handleConfirmDelete()}
      />
    </div>
  )
}
