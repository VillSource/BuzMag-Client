import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  MailCheckIcon,
  MoreHorizontalIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCheckIcon,
  UserXIcon,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"

export interface UsersMobileListProps {
  users: IdentityUser[]
  onSelectUser: (user: IdentityUser) => void
  onToggleStatus: (user: IdentityUser) => void
  onConfirmEmail: (userId: string) => void
  onRequestDelete: (user: IdentityUser) => void
}

function MobileUserActionsDrawer({
  user,
  onClose,
  onSelectUser,
  onToggleStatus,
  onConfirmEmail,
  onRequestDelete,
}: Readonly<{
  user: IdentityUser | null
  onClose: () => void
  onSelectUser: (user: IdentityUser) => void
  onToggleStatus: (user: IdentityUser) => void
  onConfirmEmail: (userId: string) => void
  onRequestDelete: (user: IdentityUser) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Drawer
      open={Boolean(user)}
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
          <DrawerTitle className="truncate">{user?.fullName}</DrawerTitle>
        </DrawerHeader>
        {user && (
          <div className="flex flex-col gap-1 p-3">
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => {
                onClose()
                onSelectUser(user)
              }}
            >
              <ShieldCheckIcon />
              {_adminOrgT("adminConsole.text.k5f0e5389ee", {
                defaultValue: "Manage roles & details",
              })}
            </Button>
            {!user.emailConfirmed && (
              <Button
                variant="ghost"
                className="justify-start"
                onClick={() => {
                  onClose()
                  onConfirmEmail(user.id)
                }}
              >
                <MailCheckIcon />
                {_adminOrgT("adminConsole.text.kbfdda476b6", { defaultValue: "Confirm email" })}
              </Button>
            )}
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => {
                onClose()
                onToggleStatus(user)
              }}
            >
              {user.isActive ? <UserXIcon /> : <UserCheckIcon />}
              {user.isActive
                ? _adminOrgT("adminUi.identity.users.actions.deactivate")
                : _adminOrgT("adminUi.identity.users.actions.activate")}
            </Button>
            <Button
              variant="ghost"
              className="justify-start text-destructive hover:text-destructive"
              onClick={() => {
                onClose()
                onRequestDelete(user)
              }}
            >
              <Trash2Icon />
              {_adminOrgT("adminConsole.text.k9afe6c7b95", { defaultValue: "Delete user" })}
            </Button>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  )
}

export function UsersMobileList({
  users,
  onSelectUser,
  onToggleStatus,
  onConfirmEmail,
  onRequestDelete,
}: Readonly<UsersMobileListProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [menuUser, setMenuUser] = React.useState<IdentityUser | null>(null)

  return (
    <>
      <div className="flex flex-col divide-y pb-2">
        {users.map((user) => (
          <div
            key={user.id}
            className="flex min-h-15 items-center justify-between gap-2.5 px-3.5 py-2.5 active:bg-muted/50"
          >
            <button
              type="button"
              onClick={() => onSelectUser(user)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Avatar>
                {user.imageUrl && <AvatarImage src={user.imageUrl} alt={user.fullName} />}
                <AvatarFallback>{user.initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium">{user.fullName}</span>
                  {!user.emailConfirmed && (
                    <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                      {_adminOrgT("adminConsole.text.keb27a190c0", { defaultValue: "Unverified" })}
                    </Badge>
                  )}
                </div>
                <span className="truncate text-xs text-muted-foreground">
                  {user.email || `@${user.userName}`}
                </span>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <Badge variant={user.isActive ? "default" : "secondary"}>
                {user.isActive
                  ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                  : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
              </Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={_adminOrgT("adminUi.shared.actions.actionsFor", {
                  name: user.fullName,
                })}
                onClick={(e) => {
                  e.stopPropagation()
                  setMenuUser(user)
                }}
              >
                <MoreHorizontalIcon />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <MobileUserActionsDrawer
        user={menuUser}
        onClose={() => setMenuUser(null)}
        onSelectUser={onSelectUser}
        onToggleStatus={onToggleStatus}
        onConfirmEmail={onConfirmEmail}
        onRequestDelete={onRequestDelete}
      />
    </>
  )
}
