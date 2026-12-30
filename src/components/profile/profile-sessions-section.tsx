import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
import { LogOutIcon } from "lucide-react"
import type { UserSessionDto } from "@/api/generated/types/UserSessionDto"
import { SessionDeviceIcon } from "@/components/admin-console/identity/session-device-icon"
import { ProfileSettingsSectionHeader } from "@/components/profile/profile-section-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatProfileDateTime } from "@/lib/profile/profile-parsers"

function formatSessionTitle(
  session: UserSessionDto,
  t: ReturnType<typeof useProfileTranslation>["t"]
): string {
  const browser = [session.browser, session.browserVersion].filter(Boolean).join(" ")
  const os = [session.operatingSystem, session.osVersion].filter(Boolean).join(" ")
  if (browser && os) {
    return t("profile.dynamic.sessionTitle", { browser, os })
  }
  return browser || os || session.deviceType || t("profile.dynamic.activeSession")
}

function SessionRow({
  session,
  isRevokingSession,
  onRevokeSession,
}: Readonly<{
  session: UserSessionDto
  isRevokingSession: boolean
  onRevokeSession: (sessionId: string) => void
}>) {
  const { t: _profileT } = useProfileTranslation()
  return (
    <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <SessionDeviceIcon deviceType={session.deviceType ?? ""} />
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-medium">
              {formatSessionTitle(session, _profileT)}
            </span>
            {session.isCurrentSession && (
              <Badge variant="secondary" className="text-[10px]">
                {_profileT("profile.text.kc00e0d2992", { defaultValue: "Your current session" })}
              </Badge>
            )}
          </div>
          <span className="truncate text-xs text-muted-foreground">
            {session.ipAddress || _profileT("profile.dynamic.unknownIp")}{" "}
            {_profileT("profile.text.kc2fbb6643b", { defaultValue: "· Last active" })}{" "}
            {formatProfileDateTime(session.lastActivityAt)}
          </span>
        </div>
      </div>

      {!session.isCurrentSession && session.id && (
        <Button
          variant="outline"
          size="xs"
          disabled={isRevokingSession}
          onClick={() => onRevokeSession(session.id ?? "")}
          className="self-start text-destructive hover:text-destructive sm:self-center"
        >
          {_profileT("profile.text.k0be720759f", { defaultValue: "Revoke" })}
        </Button>
      )}
    </div>
  )
}

function SessionsListBody({
  sessions,
  isLoading,
  isRevokingSession,
  onRevokeSession,
}: Readonly<{
  sessions: UserSessionDto[]
  isLoading: boolean
  isRevokingSession: boolean
  onRevokeSession: (sessionId: string) => void
}>) {
  const { t: _profileT } = useProfileTranslation()
  if (isLoading) {
    return (
      <div className="rounded-lg border px-4">
        <div className="flex flex-col divide-y">
          {["s1", "s2", "s3"].map((key) => (
            <div
              key={key}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="size-8 shrink-0 rounded-md" />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-44 max-w-full" />
                  <Skeleton className="h-3 w-56 max-w-full" />
                </div>
              </div>
              <Skeleton className="h-7 w-16 shrink-0 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {_profileT("profile.text.kba46f3c935", {
          defaultValue: "No active sessions returned by the server.",
        })}
      </p>
    )
  }

  return (
    <div className="rounded-lg border px-4">
      <div className="flex flex-col divide-y">
        {sessions.map((session, index) => (
          <SessionRow
            key={session.id ?? `session-${index}`}
            session={session}
            isRevokingSession={isRevokingSession}
            onRevokeSession={onRevokeSession}
          />
        ))}
      </div>
    </div>
  )
}

export function ProfileSessionsSection({
  sessions,
  isLoading,
  isRevokingSession,
  isRevokingAll,
  onRevokeSession,
  onRequestRevokeAll,
}: Readonly<{
  sessions: UserSessionDto[]
  isLoading: boolean
  isRevokingSession: boolean
  isRevokingAll: boolean
  onRevokeSession: (sessionId: string) => void
  onRequestRevokeAll: () => void
}>) {
  const { t: _profileT } = useProfileTranslation()
  const hasOtherSessions = sessions.some((s) => !s.isCurrentSession)

  return (
    <div>
      <ProfileSettingsSectionHeader
        title={_profileT("profile.text.ke5dbf51627", { defaultValue: "Web sessions" })}
        description={_profileT("profile.text.kff56981d1a", {
          defaultValue:
            "Devices currently signed into your account. Revoke any session that you do not recognize.",
        })}
        dataSource="live"
        action={
          hasOtherSessions ? (
            <Button
              variant="outline"
              size="sm"
              disabled={isRevokingAll}
              onClick={onRequestRevokeAll}
            >
              <LogOutIcon />
              {_profileT("profile.text.k91a9e09035", { defaultValue: "Revoke other sessions" })}
            </Button>
          ) : null
        }
      />

      <SessionsListBody
        sessions={sessions}
        isLoading={isLoading}
        isRevokingSession={isRevokingSession}
        onRevokeSession={onRevokeSession}
      />
    </div>
  )
}
