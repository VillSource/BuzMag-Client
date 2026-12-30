import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { RefreshCwIcon } from "lucide-react"
import type { SessionRevokeAllTarget } from "@/components/admin-console/identity/session-revoke-all-modal"
import { SessionsToolbar } from "@/components/admin-console/identity/sessions-toolbar"
import {
  SessionsListRegion,
  SessionsOverlays,
} from "@/components/admin-console/identity/sessions-workspace-sections"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  type SessionSearchFilters,
  useIdentitySessionMutations,
  useTenantSessionsQuery,
} from "@/hooks/use-identity-sessions"
import type { IdentitySession } from "@/lib/identity/session-api-parsers"

const INITIAL_FILTERS: SessionSearchFilters = {
  pageNumber: 1,
  pageSize: 10,
  search: "",
  includeInactive: false,
}

function useSessionsWorkspaceState() {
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
    if (!session.userId) return
    setRevokeAllTarget({
      userId: session.userId,
      userLabel: session.userName || session.userEmail || session.userId,
    })
  }

  const handleConfirmRevoke = async () => {
    if (!revokeTarget?.userId) return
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

  return {
    filters,
    setFilters,
    setSelectedSessionId,
    revokeTarget,
    setRevokeTarget,
    revokeAllTarget,
    setRevokeAllTarget,
    sessionsQuery,
    mutations,
    selectedSession,
    openRevokeAll,
    handleConfirmRevoke,
  }
}

export function SessionsWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const s = useSessionsWorkspaceState()

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.kc71ffaf9d9", { defaultValue: "Active Sessions" })}
        description={_adminOrgT("adminConsole.text.kad199352f4", {
          defaultValue: "Monitor tenant sign-in sessions and revoke compromised access.",
        })}
        count={s.sessionsQuery.paged.totalCount}
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={s.sessionsQuery.isFetching}
            onClick={() => void s.sessionsQuery.refetch()}
          >
            <RefreshCwIcon className={s.sessionsQuery.isFetching ? "animate-spin" : undefined} />
            {_adminOrgT("adminConsole.text.k56e3badc4e", { defaultValue: "Refresh" })}
          </Button>
        }
      />
      <SessionsToolbar
        search={s.filters.search}
        includeInactive={s.filters.includeInactive}
        isFetching={s.sessionsQuery.isFetching}
        onSearchChange={(v) => s.setFilters((prev) => ({ ...prev, search: v, pageNumber: 1 }))}
        onIncludeInactiveChange={(v) =>
          s.setFilters((prev) => ({ ...prev, includeInactive: v, pageNumber: 1 }))
        }
        onRefresh={() => void s.sessionsQuery.refetch()}
        onReset={() => s.setFilters(INITIAL_FILTERS)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <SessionsListRegion
          isLoading={s.sessionsQuery.isLoading}
          isError={s.sessionsQuery.isError}
          sessions={s.sessionsQuery.paged.items}
          onRetry={() => void s.sessionsQuery.refetch()}
          onSelectSession={(session) => s.setSelectedSessionId(session.id)}
          onRevokeSession={s.setRevokeTarget}
          onRevokeAllForUser={s.openRevokeAll}
        />
      </div>
      <AdminPagination
        pageNumber={s.sessionsQuery.paged.pageNumber}
        totalPages={s.sessionsQuery.paged.totalPages}
        totalCount={s.sessionsQuery.paged.totalCount}
        itemLabel={_adminOrgT("adminUi.identity.sessions.paginationLabel")}
        hasPrevious={s.sessionsQuery.paged.hasPrevious}
        hasNext={s.sessionsQuery.paged.hasNext}
        onPageChange={(page) => s.setFilters((prev) => ({ ...prev, pageNumber: page }))}
      />
      <SessionsOverlays
        selectedSession={s.selectedSession}
        revokeTarget={s.revokeTarget}
        revokeAllTarget={s.revokeAllTarget}
        mutations={s.mutations}
        onCloseDetail={() => s.setSelectedSessionId(null)}
        onRequestRevoke={s.setRevokeTarget}
        onRequestRevokeAll={s.openRevokeAll}
        onCancelRevoke={() => s.setRevokeTarget(null)}
        onConfirmRevoke={() => void s.handleConfirmRevoke()}
        onCancelRevokeAll={() => s.setRevokeAllTarget(null)}
        onConfirmRevokeAll={async (userId, reason) => {
          await s.mutations.revokeAllUserSessions(userId, reason)
        }}
      />
    </div>
  )
}
