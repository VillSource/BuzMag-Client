import "@/lib/i18n"
import * as React from "react"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import type { LeaveActionKind } from "@/components/people/leave/requests/leave-request-action-modal"
import { LeaveRequestsOverlays } from "@/components/people/leave/requests/leave-requests-overlays"
import { LeaveRequestsWorkspaceBody } from "@/components/people/leave/requests/leave-requests-workspace-body"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  useLeaveRequestDetailQuery,
  useLeaveRequestMutations,
  useLeaveRequestsListQuery,
} from "@/hooks/use-people-leave-requests"
import { useLeaveTypesQuery } from "@/hooks/use-people-leave-setup"
import { useLeaveRequestStatusOptions, useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"
import { usePeopleWorkerOptions } from "@/hooks/use-people-lookups"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"
import { resolveWorkerApiId } from "@/lib/people/time-attendance-helpers"

export interface LeaveRequestsWorkspaceProps {
  initialEmployeeId?: string
  initialStatus?: string
}

function useLeaveRequestLookups(legalEntityRefId: string | null) {
  const workersQuery = usePeopleWorkerOptions({
    legalEntityRefId: legalEntityRefId ?? undefined,
  })
  const leaveTypesQuery = useLeaveTypesQuery()
  const leaveTypeLookup = useLeaveTypeLookupOptions()
  const statusEnum = useLeaveRequestStatusOptions()

  const workerOptions = React.useMemo(
    () => workersQuery.options.map((w) => ({ ...w, value: resolveWorkerApiId(w) })),
    [workersQuery.options]
  )
  const workerNameById = React.useMemo(
    () => new Map(workerOptions.map((w) => [w.value, w.label])),
    [workerOptions]
  )
  const leaveTypeNameById = React.useMemo(
    () => new Map(leaveTypeLookup.options.map((lt) => [lt.value, lt.label])),
    [leaveTypeLookup.options]
  )

  return {
    workerOptions,
    workerNameById,
    leaveTypes: leaveTypesQuery.paged.items,
    leaveTypeOptions: leaveTypeLookup.selectOptions,
    leaveTypeNameById,
    statusOptions: statusEnum.options,
    statusLabels: statusEnum.labelMap,
  }
}

function useLeaveRequestFilters(initialEmployeeId?: string, initialStatus?: string) {
  const [pageNumber, setPageNumber] = React.useState(1)
  const [statusFilter, setStatusFilter] = React.useState<string>(initialStatus ?? "ALL")
  const [employeeFilter, setEmployeeFilter] = React.useState<string | null>(
    initialEmployeeId ?? null
  )
  const [leaveTypeFilter, setLeaveTypeFilter] = React.useState<string | null>(null)
  const [dateRange, setDateRange] = React.useState({ fromDate: "", toDate: "" })

  return {
    pageNumber,
    setPageNumber,
    statusFilter,
    employeeFilter,
    leaveTypeFilter,
    dateRange,
    onStatusChange: (value: string) => {
      setStatusFilter(value)
      setPageNumber(1)
    },
    onEmployeeChange: (value: string | null) => {
      setEmployeeFilter(value)
      setPageNumber(1)
    },
    onLeaveTypeChange: (value: string | null) => {
      setLeaveTypeFilter(value)
      setPageNumber(1)
    },
    onDateRangeChange: (value: { fromDate: string; toDate: string }) => {
      setDateRange(value)
      setPageNumber(1)
    },
  }
}

export function LeaveRequestsWorkspace({
  initialEmployeeId,
  initialStatus,
}: Readonly<LeaveRequestsWorkspaceProps>) {
  const isMobile = useIsMobile()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const filters = useLeaveRequestFilters(initialEmployeeId, initialStatus)
  const [composerOpen, setComposerOpen] = React.useState(false)
  const [editingDraft, setEditingDraft] = React.useState<LeaveRequestDto | null>(null)
  const [selectedRequestId, setSelectedRequestId] = React.useState<string | null>(null)
  const [actionState, setActionState] = React.useState<{
    request: LeaveRequestDto
    kind: LeaveActionKind
  } | null>(null)

  const lookups = useLeaveRequestLookups(activeLegalEntityRefId)
  const listQuery = useLeaveRequestsListQuery({
    pageNumber: filters.pageNumber,
    employeeId: filters.employeeFilter,
    leaveTypeId: filters.leaveTypeFilter,
    status: filters.statusFilter === "ALL" ? null : filters.statusFilter,
    fromDate: filters.dateRange.fromDate || undefined,
    toDate: filters.dateRange.toDate || undefined,
  })
  const detailQuery = useLeaveRequestDetailQuery(selectedRequestId)
  const mutations = useLeaveRequestMutations()

  const activeRequest =
    detailQuery.data ?? listQuery.paged.items.find((r) => r.refId === selectedRequestId) ?? null
  const openCreate = () => {
    setEditingDraft(null)
    setComposerOpen(true)
  }

  return (
    <LeaveRequestsWorkspaceBody
      isMobile={isMobile}
      statusFilter={filters.statusFilter}
      employeeFilter={filters.employeeFilter}
      leaveTypeFilter={filters.leaveTypeFilter}
      dateRange={filters.dateRange}
      lookups={lookups}
      items={listQuery.paged.items}
      isLoading={listQuery.isLoading}
      isError={listQuery.isError}
      error={listQuery.error}
      pageNumber={listQuery.paged.pageNumber}
      totalPages={listQuery.paged.totalPages}
      totalCount={listQuery.paged.totalCount}
      hasPrevious={listQuery.paged.hasPrevious}
      hasNext={listQuery.paged.hasNext}
      onStatusChange={filters.onStatusChange}
      onEmployeeChange={filters.onEmployeeChange}
      onLeaveTypeChange={filters.onLeaveTypeChange}
      onDateRangeChange={filters.onDateRangeChange}
      onRetry={() => void listQuery.refetch()}
      onCreate={openCreate}
      onSelect={setSelectedRequestId}
      onPageChange={filters.setPageNumber}
      overlays={
        <LeaveRequestsOverlays
          composerOpen={composerOpen}
          editingDraft={editingDraft}
          employeeFilter={filters.employeeFilter}
          workerOptions={lookups.workerOptions}
          leaveTypes={lookups.leaveTypes}
          selectedRequestId={selectedRequestId}
          activeRequest={activeRequest}
          detailLoading={detailQuery.isLoading}
          detailError={detailQuery.isError}
          workerNameById={lookups.workerNameById}
          leaveTypeNameById={lookups.leaveTypeNameById}
          actionState={actionState}
          mutations={mutations}
          onComposerOpenChange={setComposerOpen}
          onCloseDetail={() => setSelectedRequestId(null)}
          onRetryDetail={() => void detailQuery.refetch()}
          onEditDraft={(req) => {
            setEditingDraft(req)
            setComposerOpen(true)
          }}
          onTriggerAction={(request, kind) => setActionState({ request, kind })}
          onCloseAction={() => setActionState(null)}
        />
      }
    />
  )
}
