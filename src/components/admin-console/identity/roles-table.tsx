import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { MoreHorizontalIcon } from "lucide-react"
import {
  DesktopRoleMenu,
  MobileRoleActionsDrawer,
} from "@/components/admin-console/identity/roles-table-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

export interface RolesTableProps {
  roles: IdentityRole[]
  onManagePermissions: (role: IdentityRole) => void
  onEditRole: (role: IdentityRole) => void
  onRequestDelete: (role: IdentityRole) => void
}

function MobileRolesList({
  roles,
  onManagePermissions,
  onEditRole,
  onRequestDelete,
}: Readonly<RolesTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [mobileMenuRole, setMobileMenuRole] = React.useState<IdentityRole | null>(null)

  return (
    <>
      <div className="flex flex-col divide-y">
        {roles.map((role) => (
          <div
            key={role.id}
            className="flex items-center justify-between gap-3 px-4 py-3 active:bg-muted/50"
          >
            <button
              type="button"
              onClick={() => onManagePermissions(role)}
              className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="truncate text-sm font-medium">{role.name}</span>
              <span className="truncate text-xs text-muted-foreground">
                {role.description || _adminOrgT("adminUi.shared.empty.noDescription")}
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-1.5">
              <Badge variant="secondary" className="tabular-nums">
                {role.permissions.length}
              </Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={_adminOrgT("adminUi.shared.actions.actionsFor", { name: role.name })}
                onClick={(e) => {
                  e.stopPropagation()
                  setMobileMenuRole(role)
                }}
              >
                <MoreHorizontalIcon />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <MobileRoleActionsDrawer
        role={mobileMenuRole}
        onClose={() => setMobileMenuRole(null)}
        onManagePermissions={onManagePermissions}
        onEditRole={onEditRole}
        onRequestDelete={onRequestDelete}
      />
    </>
  )
}

export function RolesTable({
  roles,
  onManagePermissions,
  onEditRole,
  onRequestDelete,
}: Readonly<RolesTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <MobileRolesList
        roles={roles}
        onManagePermissions={onManagePermissions}
        onEditRole={onEditRole}
        onRequestDelete={onRequestDelete}
      />
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("adminConsole.text.kc3f104d136", { defaultValue: "Role" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k55f8ebc805", { defaultValue: "Description" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kd06d555709", { defaultValue: "Permissions" })}
          </TableHead>
          <TableHead className="w-14 pr-6 text-right">
            {_adminOrgT("adminConsole.text.kc3cd636a58", { defaultValue: "Actions" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {roles.map((role) => (
          <TableRow
            key={role.id}
            onClick={() => onManagePermissions(role)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6 font-medium">{role.name}</TableCell>
            <TableCell className="max-w-md truncate text-muted-foreground">
              {role.description || "—"}
            </TableCell>
            <TableCell>
              <Badge variant="secondary" className="tabular-nums">
                {_adminOrgT("adminUi.identity.roles.permissionCount", {
                  count: role.permissions.length,
                })}
              </Badge>
            </TableCell>
            <TableCell className="pr-6 text-right">
              <DesktopRoleMenu
                role={role}
                onManagePermissions={onManagePermissions}
                onEditRole={onEditRole}
                onRequestDelete={onRequestDelete}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
