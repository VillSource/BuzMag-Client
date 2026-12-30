import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { AdminPanelError } from "@/components/admin-console/shared/admin-list-states"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { PermissionListContent } from "@/components/admin-console/identity/role-permission-groups"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { useRolePermissionsDetail } from "@/hooks/use-identity-roles"
import { groupPermissionsByResource, type IdentityRole } from "@/lib/identity/identity-api-parsers"

export interface RolePermissionsPanelProps {
  role: IdentityRole | null
  isSaving: boolean
  onOpenChange: (open: boolean) => void
  onSavePermissions: (roleId: string, permissions: string[]) => Promise<unknown>
}

function RolePermissionsFooter({
  selectedCount,
  dirty,
  isSaving,
  onReset,
  onSave,
}: Readonly<{
  selectedCount: number
  dirty: boolean
  isSaving: boolean
  onReset: () => void
  onSave: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
      <span className="text-xs text-muted-foreground tabular-nums">
        {selectedCount} selected{dirty ? " · unsaved" : ""}
      </span>
      <div className="flex items-center gap-2">
        {dirty && (
          <Button type="button" variant="ghost" size="sm" disabled={isSaving} onClick={onReset}>
            {_adminOrgT("adminConsole.text.k44c57abd88", { defaultValue: "Reset" })}
          </Button>
        )}
        <Button type="button" size="sm" disabled={!dirty || isSaving} onClick={onSave}>
          {isSaving && <Spinner className="size-3.5" />}
          {_adminOrgT("adminConsole.text.kf5f940cfe2", { defaultValue: "Save permissions" })}
        </Button>
      </div>
    </div>
  )
}

function RolePermissionsBody({
  role,
  isSaving,
  onSavePermissions,
}: Readonly<{
  role: IdentityRole
  isSaving: boolean
  onSavePermissions: (roleId: string, permissions: string[]) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const detail = useRolePermissionsDetail(role.id)
  const [search, setSearch] = React.useState("")
  const [draftSelected, setDraftSelected] = React.useState<Set<string> | null>(null)

  const initialPermissions = detail.role?.permissions ?? role.permissions
  const selected = React.useMemo(
    () => draftSelected ?? new Set(initialPermissions),
    [draftSelected, initialPermissions]
  )
  const groups = React.useMemo(
    () => groupPermissionsByResource(detail.catalog, search),
    [detail.catalog, search]
  )

  const mutateSelection = (updater: (next: Set<string>) => void) => {
    const next = new Set(selected)
    updater(next)
    setDraftSelected(next)
  }

  const handleSave = async () => {
    try {
      await onSavePermissions(role.id, Array.from(selected))
      setDraftSelected(null)
    } catch {
      // Handled by mutation toast; keep draft intact.
    }
  }

  return (
    <>
      <div className="border-b px-4 py-3">
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={_adminOrgT("adminConsole.text.k4560704c26", {
            defaultValue: "Filter permissions by resource or action...",
          })}
          className="w-full"
        />
      </div>
      <ScrollArea className="min-h-0 flex-1">
        {detail.isError ? (
          <AdminPanelError
            message={_adminOrgT("adminUi.identity.roles.errors.loadPermissions")}
            onRetry={detail.refetch}
          />
        ) : (
          <PermissionListContent
            isLoading={detail.isLoading}
            groups={groups}
            selected={selected}
            isSaving={isSaving}
            onToggleEntry={(name, checked) =>
              mutateSelection((next) => (checked ? next.add(name) : next.delete(name)))
            }
            onToggleGroup={(names, checked) =>
              mutateSelection((next) => {
                for (const name of names) {
                  if (checked) {
                    next.add(name)
                  } else {
                    next.delete(name)
                  }
                }
              })
            }
          />
        )}
      </ScrollArea>
      <RolePermissionsFooter
        selectedCount={selected.size}
        dirty={Boolean(draftSelected)}
        isSaving={isSaving}
        onReset={() => setDraftSelected(null)}
        onSave={() => void handleSave()}
      />
    </>
  )
}

export function RolePermissionsPanel({
  role,
  isSaving,
  onOpenChange,
  onSavePermissions,
}: Readonly<RolePermissionsPanelProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsivePanel
      open={Boolean(role)}
      onOpenChange={onOpenChange}
      title={
        role
          ? _adminOrgT("adminUi.identity.roles.permissions.panelTitleNamed", { name: role.name })
          : _adminOrgT("adminUi.identity.roles.permissions.panelTitle")
      }
      description={
        role?.description || _adminOrgT("adminUi.identity.roles.permissions.panelDescription")
      }
      desktopMaxWidthClass="sm:max-w-xl"
    >
      {role && (
        <RolePermissionsBody
          key={role.id}
          role={role}
          isSaving={isSaving}
          onSavePermissions={onSavePermissions}
        />
      )}
    </AdminResponsivePanel>
  )
}
