import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { EyeIcon, LogOutIcon, MoreHorizontalIcon, ShieldOffIcon } from "lucide-react"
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
import { formatSessionRelativeTime, type IdentitySession } from "@/lib/identity/session-api-parsers"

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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const canRevokeOne = Boolean(session.userId) && session.isActive

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={_adminOrgT("adminUi.identity.sessions.actions.menuAria", {
              target: session.userName || session.id,
            })}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => onSelectSession(session)}>
          <EyeIcon />
          {_adminOrgT("adminConsole.text.k4ea71060ea", { defaultValue: "Inspect details" })}
        </DropdownMenuItem>
        {canRevokeOne && (
          <DropdownMenuItem variant="destructive" onClick={() => onRevokeSession(session)}>
            <LogOutIcon />
            {_adminOrgT("adminConsole.text.kca8440c640", { defaultValue: "Revoke session" })}
          </DropdownMenuItem>
        )}
        {session.userId && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => onRevokeAllForUser(session)}>
              <ShieldOffIcon />
              {_adminOrgT("adminConsole.text.k9ff0367c4a", { defaultValue: "Revoke all for user" })}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function SessionsTable(props: Readonly<SessionsTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()

  if (isMobile) {
    return <SessionsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("adminConsole.text.k9f8a2389a2", { defaultValue: "User" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kb8037b01e3", { defaultValue: "Device & Browser" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k11f51070ce", { defaultValue: "IP Address" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kd14edf88db", { defaultValue: "Last Activity" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
          <TableHead className="w-14 pr-6 text-right">
            {_adminOrgT("adminConsole.text.kc3cd636a58", { defaultValue: "Actions" })}
          </TableHead>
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
                  {session.userName || _adminOrgT("adminUi.identity.common.unknownUser")}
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
                  {session.isActive
                    ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                    : "Ended"}
                </Badge>
                {session.isCurrentSession && (
                  <Badge variant="outline">
                    {_adminOrgT("adminConsole.text.k4fc0e2bc80", { defaultValue: "Current" })}
                  </Badge>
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
