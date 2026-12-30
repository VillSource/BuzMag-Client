import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { UserRoleDto } from "@/api/generated/types/UserRoleDto"
import { AdminPanelError } from "@/components/admin-console/shared/admin-list-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import type { IdentityGroup } from "@/lib/identity/identity-api-parsers"

function UserRolesSkeleton() {
  return (
    <div className="flex flex-col divide-y px-4">
      {["r1", "r2", "r3", "r4"].map((key) => (
        <div key={key} className="flex items-start gap-3 py-3">
          <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

function UserRolesFooter({
  dirty,
  isSaving,
  onReset,
  onSave,
}: Readonly<{
  dirty: boolean
  isSaving: boolean
  onReset: () => void
  onSave: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
      <span className="text-xs text-muted-foreground">
        {dirty
          ? _adminOrgT("adminUi.shared.status.unsavedChanges")
          : _adminOrgT("adminUi.shared.status.upToDate")}
      </span>
      <div className="flex items-center gap-2">
        {dirty && (
          <Button size="sm" variant="ghost" disabled={isSaving} onClick={onReset}>
            {_adminOrgT("adminConsole.text.k44c57abd88", { defaultValue: "Reset" })}
          </Button>
        )}
        <Button size="sm" disabled={!dirty || isSaving} onClick={onSave}>
          {isSaving && <Spinner className="size-3.5" />}
          {_adminOrgT("adminConsole.text.kcb86dddc2e", { defaultValue: "Save roles" })}
        </Button>
      </div>
    </div>
  )
}

export function UserRolesTab({
  userId,
  roles,
  isLoading,
  isError,
  isSaving,
  onRetry,
  onSaveRoles,
}: Readonly<{
  userId: string
  roles: UserRoleDto[]
  isLoading: boolean
  isError: boolean
  isSaving: boolean
  onRetry: () => void
  onSaveRoles: (userId: string, roles: UserRoleDto[]) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [draftRoles, setDraftRoles] = React.useState<UserRoleDto[] | null>(null)
  const resolvedRoles = draftRoles ?? roles

  if (isLoading) return <UserRolesSkeleton />
  if (isError) {
    return (
      <AdminPanelError
        message={_adminOrgT("adminUi.identity.users.errors.loadRoles")}
        onRetry={onRetry}
      />
    )
  }
  if (resolvedRoles.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k941ea63bbc", {
          defaultValue: "No assignable roles found for this tenant.",
        })}
      </p>
    )
  }

  const toggleRole = (roleKey: string, enabled: boolean) => {
    setDraftRoles((prev) =>
      (prev ?? roles).map((item) =>
        (item.roleId ?? item.roleName) === roleKey
          ? {
              roleId: item.roleId,
              roleName: item.roleName,
              description: item.description,
              enabled,
            }
          : item
      )
    )
  }

  const handleSave = async () => {
    try {
      await onSaveRoles(userId, resolvedRoles)
      setDraftRoles(null)
    } catch {
      // Handled by mutation toast; keep draft intact.
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col divide-y px-4">
          {resolvedRoles.map((role) => {
            const key = role.roleId ?? role.roleName ?? ""
            return (
              <label key={key} className="flex cursor-pointer items-start gap-3 py-3 text-sm">
                <Checkbox
                  checked={Boolean(role.enabled)}
                  disabled={isSaving}
                  onCheckedChange={(checked) => toggleRole(key, Boolean(checked))}
                  className="mt-0.5"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium leading-tight">{role.roleName}</span>
                  {role.description && (
                    <span className="text-xs text-muted-foreground">{role.description}</span>
                  )}
                </div>
              </label>
            )
          })}
        </div>
      </ScrollArea>
      <UserRolesFooter
        dirty={Boolean(draftRoles)}
        isSaving={isSaving}
        onReset={() => setDraftRoles(null)}
        onSave={() => void handleSave()}
      />
    </div>
  )
}

export function UserGroupsTab({
  groups,
  isLoading,
  isError,
  onRetry,
}: Readonly<{
  groups: IdentityGroup[]
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return (
      <div className="flex flex-col divide-y px-4">
        {["g1", "g2", "g3"].map((key) => (
          <div key={key} className="flex flex-col gap-1.5 py-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-3 w-3/4" />
            <div className="mt-1 flex gap-1">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }
  if (isError) {
    return (
      <AdminPanelError
        message={_adminOrgT("adminUi.identity.users.errors.loadGroups")}
        onRetry={onRetry}
      />
    )
  }
  if (groups.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k9a6bb9e408", {
          defaultValue: "This user is not a member of any group.",
        })}
      </p>
    )
  }
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col divide-y px-4">
        {groups.map((group) => (
          <div key={group.id} className="flex flex-col gap-1 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{group.name}</span>
              {group.isDefault && (
                <Badge variant="secondary">
                  {_adminOrgT("adminConsole.text.k808d7dca8a", { defaultValue: "Default" })}
                </Badge>
              )}
            </div>
            {group.description && (
              <p className="text-xs text-muted-foreground">{group.description}</p>
            )}
            {group.roleNames.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {group.roleNames.map((roleName) => (
                  <Badge key={roleName} variant="outline">
                    {roleName}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}
