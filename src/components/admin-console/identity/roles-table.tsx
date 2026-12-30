import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { KeyRoundIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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

function DesktopRoleMenu({
  role,
  onManagePermissions,
  onEditRole,
  onRequestDelete,
}: Readonly<{
  role: IdentityRole
  onManagePermissions: (role: IdentityRole) => void
  onEditRole: (role: IdentityRole) => void
  onRequestDelete: (role: IdentityRole) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={_adminOrgT("adminUi.shared.actions.actionsFor", { name: role.name })}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => onManagePermissions(role)}>
          <KeyRoundIcon />
          {_adminOrgT("adminConsole.text.k3fcf22765c", { defaultValue: "Manage permissions" })}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEditRole(role)}>
          <PencilIcon />
          {_adminOrgT("adminConsole.text.k61dd63e9c3", { defaultValue: "Edit role" })}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => onRequestDelete(role)}>
          <Trash2Icon />
          {_adminOrgT("adminConsole.text.kfbf0667eaa", { defaultValue: "Delete role" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MobileRoleActionsDrawer({
  role,
  onClose,
  onManagePermissions,
  onEditRole,
  onRequestDelete,
}: Readonly<{
  role: IdentityRole | null
  onClose: () => void
  onManagePermissions: (role: IdentityRole) => void
  onEditRole: (role: IdentityRole) => void
  onRequestDelete: (role: IdentityRole) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Drawer
      open={Boolean(role)}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      swipeDirection="down"
      showSwipeHandle
    >
      <DrawerContent>
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle className="truncate">{role?.name}</DrawerTitle>
        </DrawerHeader>
        {role && (
          <div className="flex flex-col gap-1 p-3">
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => {
                onClose()
                onManagePermissions(role)
              }}
            >
              <KeyRoundIcon />
              {_adminOrgT("adminConsole.text.k3fcf22765c", { defaultValue: "Manage permissions" })}
            </Button>
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => {
                onClose()
                onEditRole(role)
              }}
            >
              <PencilIcon />
              {_adminOrgT("adminConsole.text.k61dd63e9c3", { defaultValue: "Edit role" })}
            </Button>
            <Button
              variant="ghost"
              className="justify-start text-destructive hover:text-destructive"
              onClick={() => {
                onClose()
                onRequestDelete(role)
              }}
            >
              <Trash2Icon />
              {_adminOrgT("adminConsole.text.kfbf0667eaa", { defaultValue: "Delete role" })}
            </Button>
          </div>
        )}
      </DrawerContent>
    </Drawer>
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
  const [mobileMenuRole, setMobileMenuRole] = React.useState<IdentityRole | null>(null)

  if (isMobile) {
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
