import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { LogOutIcon, ShieldOffIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  formatSessionDateTime,
  formatSessionRelativeTime,
  type IdentitySession,
} from "@/lib/identity/session-api-parsers"

export function SessionMetadataSection({
  session,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<{
  session: IdentitySession
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col gap-3 border-b p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={session.isActive ? "default" : "secondary"}>
          {session.isActive
            ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
            : "Ended"}
        </Badge>
        {session.isCurrentSession && (
          <Badge variant="outline">
            {_adminOrgT("adminConsole.text.ke8ae2dcb43", { defaultValue: "Current session" })}
          </Badge>
        )}
        <Badge variant="outline">{session.deviceType}</Badge>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <dt className="text-muted-foreground">
            {_adminOrgT("adminConsole.text.k54a2cf5e63", { defaultValue: "Browser" })}
          </dt>
          <dd className="font-medium">{session.browserLabel}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {_adminOrgT("adminConsole.text.k5a35209b60", { defaultValue: "Operating system" })}
          </dt>
          <dd className="font-medium">{session.osLabel}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {_adminOrgT("adminConsole.text.k99a1caa5a1", { defaultValue: "IP address" })}
          </dt>
          <dd className="font-mono font-medium">{session.ipAddress}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {_adminOrgT("adminConsole.text.k1c73b80620", { defaultValue: "Last activity" })}
          </dt>
          <dd className="font-medium">{formatSessionRelativeTime(session.lastActivityAt)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {_adminOrgT("adminConsole.text.k1b6c524ffb", { defaultValue: "Signed in" })}
          </dt>
          <dd className="font-medium">{formatSessionDateTime(session.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {_adminOrgT("adminConsole.text.ka99be3da0c", { defaultValue: "Expires" })}
          </dt>
          <dd className="font-medium">{formatSessionDateTime(session.expiresAt)}</dd>
        </div>
      </dl>

      {session.userId && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {session.isActive && (
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => onRevokeSession(session)}
            >
              <LogOutIcon />
              {_adminOrgT("adminConsole.text.kca8440c640", { defaultValue: "Revoke session" })}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => onRevokeAllForUser(session)}
          >
            <ShieldOffIcon />
            {_adminOrgT("adminConsole.text.k289cd1c1a5", {
              defaultValue: "Revoke all user sessions",
            })}
          </Button>
        </div>
      )}
    </div>
  )
}
