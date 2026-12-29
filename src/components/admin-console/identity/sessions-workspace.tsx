import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ActivityIcon, RefreshCwIcon } from "lucide-react"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
} from "@/components/admin-console/shared/admin-list-states"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { SessionDetailPanel } from "@/components/admin-console/identity/session-detail-panel"
import {
  SessionRevokeAllModal,
  type SessionRevokeAllTarget,
} from "@/components/admin-console/identity/session-revoke-all-modal"
import { SessionsTable } from "@/components/admin-console/identity/sessions-table"
import { SessionsToolbar } from "@/components/admin-console/identity/sessions-toolbar"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useIdentitySessionMutations,
  useTenantSessionsQuery,
  type SessionSearchFilters,
} from "@/hooks/use-identity-sessions"
import type { IdentitySession } from "@/lib/identity/session-api-parsers"

const INITIAL_FILTERS: SessionSearchFilters = {
  pageNumber: 1,
  pageSize: 10,
  search: "",
  includeInactive: false,
}

function SessionsListRegion({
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

function SessionsOverlays({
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
    ? `${revokeTarget.userName || revokeTarget.userEmail || "Session"} (${revokeTarget.deviceSummary})`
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

export function SessionsWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [filters, setFilters] = React.useState<SessionSearchFilters>(INITIAL_FILTERS)
  const [selectedSessionId, setSelectedSessionId] = React.useState<string | null>(null)
  const [revokeTarget, setRevokeTarget] = React.useState<IdentitySession | null>(null)
  const [revokeAllTarget, setRevokeAllTarget] = React.useState<SessionRevokeAllTarget | null>(null)

  const debouncedSearch = useDebouncedValue(filters.search, 250)
  const sessionsQuery = useTenantSessionsQuery({ ...filters, search: debouncedSearch })
  const mutations = useIdentitySessionMutations()

  const selectedSession = React.useMemo(
    () => sessionsQuery.paged.items.find((s) => s.id === selectedSessionId) ?? null,
    [selectedSessionId, sessionsQuery.paged.items]
  )

  const openRevokeAll = (session: IdentitySession) => {
    if (!session.userId) {
      return
    }
    setRevokeAllTarget({
      userId: session.userId,
      userLabel: session.userName || session.userEmail || session.userId,
    })
  }

  const handleConfirmRevoke = async () => {
    if (!revokeTarget?.userId) {
      return
    }
    try {
      await mutations.revokeSession(revokeTarget.userId, revokeTarget.id)
      setRevokeTarget(null)
      if (
        !filters.includeInactive &&
        sessionsQuery.paged.items.length === 1 &&
        filters.pageNumber > 1
      ) {
        setFilters((prev) => ({ ...prev, pageNumber: prev.pageNumber - 1 }))
      }
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.kc71ffaf9d9", { defaultValue: "Active Sessions" })}
        description={_adminOrgT("adminConsole.text.kad199352f4", {
          defaultValue: "Monitor tenant sign-in sessions and revoke compromised access.",
        })}
        count={sessionsQuery.paged.totalCount}
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={sessionsQuery.isFetching}
            onClick={() => void sessionsQuery.refetch()}
          >
            <RefreshCwIcon className={sessionsQuery.isFetching ? "animate-spin" : undefined} />
            {_adminOrgT("adminConsole.text.k56e3badc4e", { defaultValue: "Refresh" })}
          </Button>
        }
      />
      <SessionsToolbar
        search={filters.search}
        includeInactive={filters.includeInactive}
        isFetching={sessionsQuery.isFetching}
        onSearchChange={(v) => setFilters((prev) => ({ ...prev, search: v, pageNumber: 1 }))}
        onIncludeInactiveChange={(v) =>
          setFilters((prev) => ({ ...prev, includeInactive: v, pageNumber: 1 }))
        }
        onRefresh={() => void sessionsQuery.refetch()}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <SessionsListRegion
          isLoading={sessionsQuery.isLoading}
          isError={sessionsQuery.isError}
          sessions={sessionsQuery.paged.items}
          onRetry={() => void sessionsQuery.refetch()}
          onSelectSession={(session) => setSelectedSessionId(session.id)}
          onRevokeSession={setRevokeTarget}
          onRevokeAllForUser={openRevokeAll}
        />
      </div>
      <AdminPagination
        pageNumber={sessionsQuery.paged.pageNumber}
        totalPages={sessionsQuery.paged.totalPages}
        totalCount={sessionsQuery.paged.totalCount}
        itemLabel="sessions"
        hasPrevious={sessionsQuery.paged.hasPrevious}
        hasNext={sessionsQuery.paged.hasNext}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, pageNumber: page }))}
      />
      <SessionsOverlays
        selectedSession={selectedSession}
        revokeTarget={revokeTarget}
        revokeAllTarget={revokeAllTarget}
        mutations={mutations}
        onCloseDetail={() => setSelectedSessionId(null)}
        onRequestRevoke={setRevokeTarget}
        onRequestRevokeAll={openRevokeAll}
        onCancelRevoke={() => setRevokeTarget(null)}
        onConfirmRevoke={() => void handleConfirmRevoke()}
        onCancelRevokeAll={() => setRevokeAllTarget(null)}
        onConfirmRevokeAll={async (userId, reason) => {
          await mutations.revokeAllUserSessions(userId, reason)
        }}
      />
    </div>
  )
}
