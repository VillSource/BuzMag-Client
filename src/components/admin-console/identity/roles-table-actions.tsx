import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { KeyRoundIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

export function DesktopRoleMenu({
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

export function MobileRoleActionsDrawer({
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
