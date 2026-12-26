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
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${user.fullName}`}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => onSelectUser(user)}>
          <ShieldCheckIcon />
          Manage roles &amp; details
        </DropdownMenuItem>
        {!user.emailConfirmed && (
          <DropdownMenuItem onClick={() => onConfirmEmail(user.id)}>
            <MailCheckIcon />
            Confirm email
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onToggleStatus(user)}>
          {user.isActive ? <UserXIcon /> : <UserCheckIcon />}
          {user.isActive ? "Deactivate" : "Activate"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onRequestDelete(user)}
        >
          <Trash2Icon />
          Delete user
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function UsersTable(props: Readonly<UsersTableProps>) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return <UsersMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">User</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>2FA</TableHead>
          <TableHead className="w-14 pr-6 text-right">Actions</TableHead>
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
                  {user.imageUrl && (
                    <AvatarImage src={user.imageUrl} alt={user.fullName} />
                  )}
                  <AvatarFallback>{user.initials}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{user.fullName}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    @{user.userName}
                  </span>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <span className="truncate">{user.email}</span>
                {!user.emailConfirmed && (
                  <Badge variant="outline">Unverified</Badge>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={user.isActive ? "default" : "secondary"}>
                {user.isActive ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {user.twoFactorEnabled ? "Enabled" : "Off"}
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
