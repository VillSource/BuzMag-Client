import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  MailCheckIcon,
  MoreHorizontalIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCheckIcon,
  UserXIcon,
} from "lucide-react"
import { UsersMobileList } from "@/components/admin-console/identity/users-mobile-list"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"

export interface UsersTableProps {
  users: IdentityUser[]
  onSelectUser: (user: IdentityUser) => void
  onToggleStatus: (user: IdentityUser) => void
  onConfirmEmail: (userId: string) => void
  onRequestDelete: (user: IdentityUser) => void
}

function DesktopUserMenu({
  user,
  onSelectUser,
  onToggleStatus,
  onConfirmEmail,
  onRequestDelete,
}: Readonly<{
  user: IdentityUser
  onSelectUser: (user: IdentityUser) => void
  onToggleStatus: (user: IdentityUser) => void
  onConfirmEmail: (userId: string) => void
  onRequestDelete: (user: IdentityUser) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={_adminOrgT("adminUi.shared.actions.actionsFor", { name: user.fullName })}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => onSelectUser(user)}>
          <ShieldCheckIcon />
          {_adminOrgT("adminConsole.text.k5f0e5389ee", { defaultValue: "Manage roles & details" })}
        </DropdownMenuItem>
        {!user.emailConfirmed && (
          <DropdownMenuItem onClick={() => onConfirmEmail(user.id)}>
            <MailCheckIcon />
            {_adminOrgT("adminConsole.text.kbfdda476b6", { defaultValue: "Confirm email" })}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onToggleStatus(user)}>
          {user.isActive ? <UserXIcon /> : <UserCheckIcon />}
          {user.isActive
            ? _adminOrgT("adminConsole.text.kd65ded9428", { defaultValue: "Deactivate" })
            : _adminOrgT("adminConsole.text.k92ef08325a", { defaultValue: "Activate" })}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => onRequestDelete(user)}>
          <Trash2Icon />
          {_adminOrgT("adminConsole.text.k9afe6c7b95", { defaultValue: "Delete user" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function UsersTable(props: Readonly<UsersTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()

  if (isMobile) {
    return <UsersMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("adminConsole.text.k9f8a2389a2", { defaultValue: "User" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k84add5b295", { defaultValue: "Email" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
          <TableHead>{_adminOrgT("adminUi.identity.users.columns.twoFactor")}</TableHead>
          <TableHead className="w-14 pr-6 text-right">
            {_adminOrgT("adminConsole.text.kc3cd636a58", { defaultValue: "Actions" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.users.map((user) => (
          <TableRow
            key={user.id}
            onClick={() => props.onSelectUser(user)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex items-center gap-3">
                <Avatar>
                  {user.imageUrl && <AvatarImage src={user.imageUrl} alt={user.fullName} />}
                  <AvatarFallback>{user.initials}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{user.fullName}</span>
                  <span className="truncate text-xs text-muted-foreground">@{user.userName}</span>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <span className="truncate">{user.email}</span>
                {!user.emailConfirmed && (
                  <Badge variant="outline">
                    {_adminOrgT("adminConsole.text.keb27a190c0", { defaultValue: "Unverified" })}
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={user.isActive ? "default" : "secondary"}>
                {user.isActive
                  ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                  : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {user.twoFactorEnabled
                ? _adminOrgT("adminUi.shared.status.enabled")
                : _adminOrgT("adminUi.shared.status.off")}
            </TableCell>
            <TableCell className="pr-6 text-right">
              <DesktopUserMenu
                user={user}
                onSelectUser={props.onSelectUser}
                onToggleStatus={props.onToggleStatus}
                onConfirmEmail={props.onConfirmEmail}
                onRequestDelete={props.onRequestDelete}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
