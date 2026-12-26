import {
  EyeIcon,
  LogOutIcon,
  MoreHorizontalIcon,
  ShieldOffIcon,
} from "lucide-react"
import { SessionDeviceIcon } from "@/components/admin-console/identity/session-device-icon"
import { SessionsMobileList } from "@/components/admin-console/identity/sessions-mobile-list"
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
import {
  formatSessionRelativeTime,
  type IdentitySession,
} from "@/lib/identity/session-api-parsers"

export interface SessionsTableProps {
  sessions: IdentitySession[]
  onSelectSession: (session: IdentitySession) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}

function DesktopSessionMenu({
  session,
  onSelectSession,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<{
  session: IdentitySession
  onSelectSession: (session: IdentitySession) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}>) {
  const canRevokeOne = Boolean(session.userId) && session.isActive

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Session actions for ${session.userName || session.id}`}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => onSelectSession(session)}>
          <EyeIcon />
          Inspect details
        </DropdownMenuItem>
        {canRevokeOne && (
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onRevokeSession(session)}
          >
            <LogOutIcon />
            Revoke session
          </DropdownMenuItem>
        )}
        {session.userId && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onRevokeAllForUser(session)}
            >
              <ShieldOffIcon />
              Revoke all for user
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function SessionsTable(props: Readonly<SessionsTableProps>) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return <SessionsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">User</TableHead>
          <TableHead>Device &amp; Browser</TableHead>
          <TableHead>IP Address</TableHead>
          <TableHead>Last Activity</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-14 pr-6 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.sessions.map((session) => (
          <TableRow
            key={session.id}
            onClick={() => props.onSelectSession(session)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex flex-col">
                <span className="truncate font-medium">
                  {session.userName || "Unknown user"}
                </span>
                {session.userEmail && (
                  <span className="truncate text-xs text-muted-foreground">
                    {session.userEmail}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <SessionDeviceIcon deviceType={session.deviceType} />
                <span className="truncate text-sm">{session.deviceSummary}</span>
              </div>
            </TableCell>
            <TableCell className="font-mono text-xs text-muted-foreground">
              {session.ipAddress}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatSessionRelativeTime(session.lastActivityAt)}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-1.5">
                <Badge variant={session.isActive ? "default" : "secondary"}>
                  {session.isActive ? "Active" : "Ended"}
                </Badge>
                {session.isCurrentSession && (
                  <Badge variant="outline">Current</Badge>
                )}
              </div>
            </TableCell>
            <TableCell className="pr-6 text-right">
              <DesktopSessionMenu
                session={session}
                onSelectSession={props.onSelectSession}
                onRevokeSession={props.onRevokeSession}
                onRevokeAllForUser={props.onRevokeAllForUser}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
