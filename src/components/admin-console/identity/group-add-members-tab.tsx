import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { UserPlusIcon } from "lucide-react"
import { AdminPanelError } from "@/components/admin-console/shared/admin-list-states"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIdentityUsersQuery } from "@/hooks/use-identity-users"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"

function AvailableUsersBody({
  isLoading,
  isError,
  users,
  selectedIds,
  isAdding,
  onRetry,
  onToggleUser,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  users: IdentityUser[]
  selectedIds: Set<string>
  isAdding: boolean
  onRetry: () => void
  onToggleUser: (userId: string, checked: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return (
      <div className="flex flex-col divide-y px-4">
        {["u1", "u2", "u3", "u4"].map((key) => (
          <div key={key} className="flex items-center gap-3 py-2.5">
            <Skeleton className="size-4 shrink-0 rounded" />
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-44 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }
  if (isError) {
    return (
      <AdminPanelError
        message={_adminOrgT("adminUi.identity.groups.errors.loadUsersDirectory")}
        onRetry={onRetry}
      />
    )
  }
  if (users.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k16ee73a10f", { defaultValue: "No eligible users found." })}
      </p>
    )
  }
  return (
    <div className="flex flex-col divide-y px-4">
      {users.map((user) => (
        <label key={user.id} className="flex cursor-pointer items-center gap-3 py-2.5 text-sm">
          <Checkbox
            checked={selectedIds.has(user.id)}
            disabled={isAdding}
            onCheckedChange={(checked) => onToggleUser(user.id, Boolean(checked))}
          />
          <Avatar size="sm">
            <AvatarFallback>{user.initials}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{user.fullName}</span>
            <span className="truncate text-xs text-muted-foreground">
              {user.email || `@${user.userName}`}
            </span>
          </div>
        </label>
      ))}
    </div>
  )
}

export function GroupAddMembersTab({
  groupId,
  existingMemberIds,
  isAdding,
  onAddMembers,
}: Readonly<{
  groupId: string
  existingMemberIds: Set<string>
  isAdding: boolean
  onAddMembers: (groupId: string, userIds: string[]) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [search, setSearch] = React.useState("")
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const debouncedSearch = useDebouncedValue(search, 250)

  const usersQuery = useIdentityUsersQuery({
    pageNumber: 1,
    pageSize: 25,
    search: debouncedSearch,
    statusFilter: "all",
    emailFilter: "all",
    roleId: "all",
  })

  const availableUsers = React.useMemo(
    () => usersQuery.paged.items.filter((u) => !existingMemberIds.has(u.id)),
    [existingMemberIds, usersQuery.paged.items]
  )

  const toggleUser = (userId: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) {
        next.add(userId)
      } else {
        next.delete(userId)
      }
      return next
    })
  }

  const handleAdd = async () => {
    if (selectedIds.size === 0) {
      return
    }
    try {
      await onAddMembers(groupId, Array.from(selectedIds))
      setSelectedIds(new Set())
    } catch {
      // Handled by mutation toast; keep selected users intact.
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b px-4 py-3">
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={_adminOrgT("adminConsole.text.kbffd086bc8", {
            defaultValue: "Search users to add...",
          })}
          className="w-full"
        />
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <AvailableUsersBody
          isLoading={usersQuery.isLoading}
          isError={usersQuery.isError}
          users={availableUsers}
          selectedIds={selectedIds}
          isAdding={isAdding}
          onRetry={() => void usersQuery.refetch()}
          onToggleUser={toggleUser}
        />
      </ScrollArea>

      <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
        <span className="text-xs text-muted-foreground tabular-nums">
          {_adminOrgT("adminUi.identity.groups.members.selectedCount", {
            count: selectedIds.size,
          })}
        </span>
        <Button
          size="sm"
          disabled={selectedIds.size === 0 || isAdding}
          onClick={() => void handleAdd()}
        >
          {isAdding ? <Spinner className="size-3.5" /> : <UserPlusIcon />}
          {_adminOrgT("adminConsole.text.kb51503271b", { defaultValue: "Add members" })}
        </Button>
      </div>
    </div>
  )
}
