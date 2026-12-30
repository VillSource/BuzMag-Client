import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { LogOutIcon } from "lucide-react"
import { SessionDeviceIcon } from "@/components/admin-console/identity/session-device-icon"
import { SessionMetadataSection } from "@/components/admin-console/identity/session-metadata-section"
import { AdminPanelError } from "@/components/admin-console/shared/admin-list-states"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useUserSessionsDetailQuery } from "@/hooks/use-identity-sessions"
import { formatSessionRelativeTime, type IdentitySession } from "@/lib/identity/session-api-parsers"

export interface SessionDetailPanelProps {
  session: IdentitySession | null
  isRevoking: boolean
  onOpenChange: (open: boolean) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}

function SessionListSkeleton() {
  return (
    <div className="flex flex-col divide-y px-4">
      {["s1", "s2", "s3"].map((key) => (
        <div key={key} className="flex items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Skeleton className="size-8 shrink-0 rounded-md" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-44 max-w-full" />
            </div>
          </div>
          <Skeleton className="size-8 shrink-0 rounded-md" />
        </div>
      ))}
    </div>
  )
}

function UserSessionRow({
  item,
  isSelected,
  isRevoking,
  onRevokeSession,
}: Readonly<{
  item: IdentitySession
  isSelected: boolean
  isRevoking: boolean
  onRevokeSession: (session: IdentitySession) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <SessionDeviceIcon deviceType={item.deviceType} />
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium">{item.deviceSummary}</span>
            {isSelected && (
              <Badge variant="secondary">
                {_adminOrgT("adminConsole.text.k9a976fc228", { defaultValue: "Selected" })}
              </Badge>
            )}
            {item.isCurrentSession && (
              <Badge variant="outline">
                {_adminOrgT("adminConsole.text.k4fc0e2bc80", { defaultValue: "Current" })}
              </Badge>
            )}
          </div>
          <span className="truncate text-xs text-muted-foreground">
            {item.ipAddress} · {formatSessionRelativeTime(item.lastActivityAt)}
          </span>
        </div>
      </div>
      {item.isActive && item.userId && (
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={isRevoking}
          aria-label={_adminOrgT("adminUi.identity.sessions.actions.revokeDeviceAria", {
            device: item.deviceSummary,
          })}
          onClick={() => onRevokeSession(item)}
        >
          <LogOutIcon className="text-destructive" />
        </Button>
      )}
    </div>
  )
}

function UserSessionsListSection({
  userId,
  selectedSessionId,
  isRevoking,
  onRevokeSession,
}: Readonly<{
  userId: string | null
  selectedSessionId: string
  isRevoking: boolean
  onRevokeSession: (session: IdentitySession) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const detail = useUserSessionsDetailQuery(userId)

  if (!userId) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k1aea8a0a1c", {
          defaultValue: "No user identifier attached to this session.",
        })}
      </p>
    )
  }
  if (detail.isLoading) {
    return <SessionListSkeleton />
  }
  if (detail.isError) {
    return (
      <AdminPanelError
        message={_adminOrgT("adminUi.identity.sessions.errors.loadUserSessions")}
        onRetry={detail.refetch}
      />
    )
  }
  if (detail.sessions.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k150255f569", {
          defaultValue: "No active sessions remaining for this user.",
        })}
      </p>
    )
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col divide-y px-4">
        {detail.sessions.map((item) => (
          <UserSessionRow
            key={item.id}
            item={item}
            isSelected={item.id === selectedSessionId}
            isRevoking={isRevoking}
            onRevokeSession={onRevokeSession}
          />
        ))}
      </div>
    </ScrollArea>
  )
}

export function SessionDetailPanel({
  session,
  isRevoking,
  onOpenChange,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<SessionDetailPanelProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsivePanel
      open={Boolean(session)}
      onOpenChange={onOpenChange}
      title={
        session?.userName ||
        session?.userEmail ||
        _adminOrgT("adminUi.identity.sessions.detail.fallbackTitle")
      }
      description={session?.userEmail || session?.ipAddress || undefined}
    >
      {session && (
        <div className="flex min-h-0 flex-1 flex-col">
          <SessionMetadataSection
            session={session}
            onRevokeSession={onRevokeSession}
            onRevokeAllForUser={onRevokeAllForUser}
          />
          <div className="border-b px-4 py-2">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {_adminOrgT("adminConsole.text.ke0e14e1989", {
                defaultValue: "All sessions for user",
              })}
            </span>
          </div>
          <UserSessionsListSection
            userId={session.userId}
            selectedSessionId={session.id}
            isRevoking={isRevoking}
            onRevokeSession={onRevokeSession}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
