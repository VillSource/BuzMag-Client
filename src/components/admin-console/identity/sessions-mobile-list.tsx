import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { EyeIcon, LogOutIcon, MoreHorizontalIcon, ShieldOffIcon } from "lucide-react"
import { SessionDeviceIcon } from "@/components/admin-console/identity/session-device-icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { formatSessionRelativeTime, type IdentitySession } from "@/lib/identity/session-api-parsers"

export interface SessionsMobileListProps {
  sessions: IdentitySession[]
  onSelectSession: (session: IdentitySession) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}

function MobileSessionActionsContent({
  session,
  onClose,
  onSelectSession,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<{
  session: IdentitySession
  onClose: () => void
  onSelectSession: (session: IdentitySession) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const canRevoke = Boolean(session.userId) && session.isActive

  return (
    <div className="flex flex-col gap-1 p-3">
      <Button
        variant="ghost"
        className="justify-start"
        onClick={() => {
          onClose()
          onSelectSession(session)
        }}
      >
        <EyeIcon />
        {_adminOrgT("adminConsole.text.k653a98e808", {
          defaultValue: "Inspect session & user devices",
        })}
      </Button>
      {canRevoke && (
        <Button
          variant="ghost"
          className="justify-start text-destructive hover:text-destructive"
          onClick={() => {
            onClose()
            onRevokeSession(session)
          }}
        >
          <LogOutIcon />
          {_adminOrgT("adminConsole.text.ke73a1898c6", { defaultValue: "Revoke this session" })}
        </Button>
      )}
      {session.userId && (
        <Button
          variant="ghost"
          className="justify-start text-destructive hover:text-destructive"
          onClick={() => {
            onClose()
            onRevokeAllForUser(session)
          }}
        >
          <ShieldOffIcon />
          {_adminOrgT("adminConsole.text.kd17074d1c6", {
            defaultValue: "Revoke all sessions for user",
          })}
        </Button>
      )}
    </div>
  )
}

function MobileSessionActionsDrawer({
  session,
  onClose,
  onSelectSession,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<{
  session: IdentitySession | null
  onClose: () => void
  onSelectSession: (session: IdentitySession) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const title =
    session?.userName || session?.userEmail || _adminOrgT("adminUi.identity.sessions.fallbackName")

  return (
    <Drawer
      open={Boolean(session)}
      onOpenChange={(open) => !open && onClose()}
      swipeDirection="down"
      showSwipeHandle
    >
      <DrawerContent>
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle className="truncate">{title}</DrawerTitle>
        </DrawerHeader>
        {session && (
          <MobileSessionActionsContent
            session={session}
            onClose={onClose}
            onSelectSession={onSelectSession}
            onRevokeSession={onRevokeSession}
            onRevokeAllForUser={onRevokeAllForUser}
          />
        )}
      </DrawerContent>
    </Drawer>
  )
}

export function SessionsMobileList({
  sessions,
  onSelectSession,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<SessionsMobileListProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [menuSession, setMenuSession] = React.useState<IdentitySession | null>(null)

  return (
    <>
      <div className="flex flex-col divide-y pb-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="flex min-h-16 items-center justify-between gap-2.5 px-3.5 py-2.5 active:bg-muted/50"
          >
            <button
              type="button"
              onClick={() => onSelectSession(session)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-muted/50">
                <SessionDeviceIcon deviceType={session.deviceType} />
              </div>
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium">
                    {session.userName ||
                      session.userEmail ||
                      _adminOrgT("adminUi.identity.common.unknownUser")}
                  </span>
                  {session.isCurrentSession && (
                    <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                      {_adminOrgT("adminConsole.text.k4fc0e2bc80", { defaultValue: "Current" })}
                    </Badge>
                  )}
                </div>
                <span className="truncate text-xs text-muted-foreground">
                  {session.deviceSummary} · {session.ipAddress}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {formatSessionRelativeTime(session.lastActivityAt)}
                </span>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <Badge variant={session.isActive ? "default" : "secondary"}>
                {session.isActive
                  ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                  : "Ended"}
              </Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={_adminOrgT("adminUi.identity.sessions.actions.menuAria", {
                  target: session.userName || session.id,
                })}
                onClick={(e) => {
                  e.stopPropagation()
                  setMenuSession(session)
                }}
              >
                <MoreHorizontalIcon />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <MobileSessionActionsDrawer
        session={menuSession}
        onClose={() => setMenuSession(null)}
        onSelectSession={onSelectSession}
        onRevokeSession={onRevokeSession}
        onRevokeAllForUser={onRevokeAllForUser}
      />
    </>
  )
}
