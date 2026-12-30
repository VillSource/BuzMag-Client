import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { ActivityIcon } from "lucide-react"
import { SessionDetailPanel } from "@/components/admin-console/identity/session-detail-panel"
import {
  SessionRevokeAllModal,
  type SessionRevokeAllTarget,
} from "@/components/admin-console/identity/session-revoke-all-modal"
import { SessionsTable } from "@/components/admin-console/identity/sessions-table"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
} from "@/components/admin-console/shared/admin-list-states"
import type { useIdentitySessionMutations } from "@/hooks/use-identity-sessions"
import type { IdentitySession } from "@/lib/identity/session-api-parsers"

export function SessionsListRegion({
  isLoading,
  isError,
  sessions,
  onRetry,
  onSelectSession,
  onRevokeSession,
  onRevokeAllForUser,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  sessions: IdentitySession[]
  onRetry: () => void
  onSelectSession: (session: IdentitySession) => void
  onRevokeSession: (session: IdentitySession) => void
  onRevokeAllForUser: (session: IdentitySession) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <AdminListSkeleton />
  }
  if (isError) {
    return (
      <AdminErrorState
        title={_adminOrgT("adminConsole.text.k94f5b73955", {
          defaultValue: "Could not load sessions",
        })}
        description={_adminOrgT("adminConsole.text.k733b8b0399", {
          defaultValue: "Check your permissions or try refreshing the session list.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (sessions.length === 0) {
    return (
      <AdminEmptyState
        icon={<ActivityIcon />}
        title={_adminOrgT("adminConsole.text.k7a6259c3a6", { defaultValue: "No sessions found" })}
        description={_adminOrgT("adminConsole.text.k058c2431dd", {
          defaultValue: "No active sessions match your current search or filter.",
        })}
      />
    )
  }
  return (
    <SessionsTable
      sessions={sessions}
      onSelectSession={onSelectSession}
      onRevokeSession={onRevokeSession}
      onRevokeAllForUser={onRevokeAllForUser}
    />
  )
}

export function SessionsOverlays({
  selectedSession,
  revokeTarget,
  revokeAllTarget,
  mutations,
  onCloseDetail,
  onRequestRevoke,
  onRequestRevokeAll,
  onCancelRevoke,
  onConfirmRevoke,
  onCancelRevokeAll,
  onConfirmRevokeAll,
}: Readonly<{
  selectedSession: IdentitySession | null
  revokeTarget: IdentitySession | null
  revokeAllTarget: SessionRevokeAllTarget | null
  mutations: ReturnType<typeof useIdentitySessionMutations>
  onCloseDetail: () => void
  onRequestRevoke: (session: IdentitySession) => void
  onRequestRevokeAll: (session: IdentitySession) => void
  onCancelRevoke: () => void
  onConfirmRevoke: () => void
  onCancelRevokeAll: () => void
  onConfirmRevokeAll: (userId: string, reason: string | null) => Promise<void>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const revokeLabel = revokeTarget
    ? `${revokeTarget.userName || revokeTarget.userEmail || _adminOrgT("adminUi.identity.sessions.fallbackName")} (${revokeTarget.deviceSummary})`
    : ""

  return (
    <>
      <SessionDetailPanel
        session={selectedSession}
        isRevoking={mutations.isRevokingSession}
        onOpenChange={(open) => !open && onCloseDetail()}
        onRevokeSession={onRequestRevoke}
        onRevokeAllForUser={onRequestRevokeAll}
      />
      <AdminDeleteDialog
        open={Boolean(revokeTarget)}
        title={_adminOrgT("adminConsole.text.k3c0e5c6e17", { defaultValue: "Revoke session?" })}
        targetName={revokeLabel}
        description={
          revokeTarget?.isCurrentSession
            ? "is your current session. Revoking it will sign you out immediately."
            : "will be signed out and must re-authenticate."
        }
        confirmLabel="Revoke session"
        isPending={mutations.isRevokingSession}
        onOpenChange={(open) => !open && onCancelRevoke()}
        onConfirm={onConfirmRevoke}
      />
      <SessionRevokeAllModal
        target={revokeAllTarget}
        isPending={mutations.isRevokingAll}
        onOpenChange={(open) => !open && onCancelRevokeAll()}
        onConfirm={onConfirmRevokeAll}
      />
    </>
  )
}
