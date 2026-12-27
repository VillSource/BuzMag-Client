import { LogOutIcon, ShieldOffIcon } from "lucide-react"
import { AdminPanelError } from "@/components/admin-console/shared/admin-list-states"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { SessionDeviceIcon } from "@/components/admin-console/identity/session-device-icon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useUserSessionsDetailQuery } from "@/hooks/use-identity-sessions"
import {
  formatSessionDateTime,
  formatSessionRelativeTime,
  type IdentitySession,
} from "@/lib/identity/session-api-parsers"

export interface SessionDetailPanelProps {
  session: IdentitySession | null
  isRevoking: boolean
  onOpenChange: (open: boolean) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}

function SessionMetadataSection({
  session,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<{
  session: IdentitySession
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}>) {
  return (
    <div className="flex flex-col gap-3 border-b p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={session.isActive ? "default" : "secondary"}>
          {session.isActive ? "Active" : "Ended"}
        </Badge>
        {session.isCurrentSession && <Badge variant="outline">Current session</Badge>}
        <Badge variant="outline">{session.deviceType}</Badge>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <dt className="text-muted-foreground">Browser</dt>
          <dd className="font-medium">{session.browserLabel}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Operating system</dt>
          <dd className="font-medium">{session.osLabel}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">IP address</dt>
          <dd className="font-mono font-medium">{session.ipAddress}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Last activity</dt>
          <dd className="font-medium">
            {formatSessionRelativeTime(session.lastActivityAt)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Signed in</dt>
          <dd className="font-medium">{formatSessionDateTime(session.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Expires</dt>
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
              Revoke session
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => onRevokeAllForUser(session)}
          >
            <ShieldOffIcon />
            Revoke all user sessions
          </Button>
        </div>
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
  const detail = useUserSessionsDetailQuery(userId)

  if (!userId) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        No user identifier attached to this session.
      </p>
    )
  }
  if (detail.isLoading) {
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
  if (detail.isError) {
    return (
      <AdminPanelError
        message="Could not load user's other sessions."
        onRetry={detail.refetch}
      />
    )
  }
  if (detail.sessions.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        No active sessions remaining for this user.
      </p>
    )
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col divide-y px-4">
        {detail.sessions.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 py-3"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <SessionDeviceIcon deviceType={item.deviceType} />
              <div className="flex min-w-0 flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium">
                    {item.deviceSummary}
                  </span>
                  {item.id === selectedSessionId && (
                    <Badge variant="secondary">Selected</Badge>
                  )}
                  {item.isCurrentSession && <Badge variant="outline">Current</Badge>}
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
                aria-label={`Revoke ${item.deviceSummary}`}
                onClick={() => onRevokeSession(item)}
              >
                <LogOutIcon className="text-destructive" />
              </Button>
            )}
          </div>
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
  return (
    <AdminResponsivePanel
      open={Boolean(session)}
      onOpenChange={onOpenChange}
      title={session?.userName || session?.userEmail || "Session details"}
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
              All sessions for user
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
