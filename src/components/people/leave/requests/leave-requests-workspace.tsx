import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import { OrgPagination } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import {
  LeaveRequestActionModal,
  type LeaveActionKind,
} from "@/components/people/leave/requests/leave-request-action-modal"
import { LeaveRequestComposerModal } from "@/components/people/leave/requests/leave-request-composer-modal"
import { LeaveRequestDetailPanel } from "@/components/people/leave/requests/leave-request-detail-panel"
import {
  LeaveRequestsListBody,
  LeaveRequestsToolbar,
} from "@/components/people/leave/requests/leave-requests-parts"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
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

async function runLeaveAction(
  mutations: ReturnType<typeof useLeaveRequestMutations>,
  request: LeaveRequestDto,
  kind: LeaveActionKind,
  note: string | null
) {
  const wfId = request.currentWorkflowInstanceId ?? ""
  if (kind === "approve") {
    await mutations.approve(request.refId, {
      workflowInstanceId: wfId,
      actorId: null,
      remark: note,
    })
  } else if (kind === "reject") {
    await mutations.reject(request.refId, { workflowInstanceId: wfId, actorId: null, reason: note })
  } else if (kind === "return") {
    await mutations.returnRequest(request.refId, {
      workflowInstanceId: wfId,
      actorId: null,
      reason: note,
    })
  } else {
    await mutations.cancel(request.refId, { actorId: null, reason: note })
  }
}

function LeaveRequestsOverlays({
  composerOpen,
  editingDraft,
  employeeFilter,
  workerOptions,
  leaveTypes,
  selectedRequestId,
  activeRequest,
  detailLoading,
  detailError,
  workerNameById,
  leaveTypeNameById,
  actionState,
  mutations,
  onComposerOpenChange,
  onCloseDetail,
  onRetryDetail,
  onEditDraft,
  onTriggerAction,
  onCloseAction,
}: Readonly<{
  composerOpen: boolean
  editingDraft: LeaveRequestDto | null
  employeeFilter: string | null
  workerOptions: ReturnType<typeof usePeopleWorkerOptions>["options"]
  leaveTypes: ReturnType<typeof useLeaveTypesQuery>["paged"]["items"]
  selectedRequestId: string | null
  activeRequest: LeaveRequestDto | null
  detailLoading: boolean
  detailError: boolean
  workerNameById: Map<string, string>
  leaveTypeNameById: Map<string, string>
  actionState: { request: LeaveRequestDto; kind: LeaveActionKind } | null
  mutations: ReturnType<typeof useLeaveRequestMutations>
  onComposerOpenChange: (open: boolean) => void
  onCloseDetail: () => void
  onRetryDetail: () => void
  onEditDraft: (req: LeaveRequestDto) => void
  onTriggerAction: (request: LeaveRequestDto, kind: LeaveActionKind) => void
  onCloseAction: () => void
}>) {
  return (
    <>
      <LeaveRequestComposerModal
        open={composerOpen}
        draft={editingDraft}
        defaultEmployeeId={employeeFilter}
        workerOptions={workerOptions}
        leaveTypes={leaveTypes}
        isPending={mutations.isSaving}
        onOpenChange={onComposerOpenChange}
        onPreview={mutations.preview}
        onCreateDraft={mutations.createDraft}
        onUpdateDraft={mutations.updateDraft}
        onSubmitRequest={(id) => mutations.submit(id, { actorId: null })}
      />
      <LeaveRequestDetailPanel
        open={Boolean(selectedRequestId)}
        request={activeRequest}
        isLoading={detailLoading}
        isError={detailError}
        onRetry={onRetryDetail}
        workerName={activeRequest ? workerNameById.get(activeRequest.employeeRefId) : undefined}
        leaveTypeName={
          activeRequest ? leaveTypeNameById.get(activeRequest.leaveTypeRefId) : undefined
        }
        isActing={mutations.isActing}
        onOpenChange={(o) => !o && onCloseDetail()}
        onEditDraft={onEditDraft}
        onSubmitDraft={(req) => void mutations.submit(req.refId, { actorId: null })}
        onTriggerAction={onTriggerAction}
      />
      {actionState && (
        <LeaveRequestActionModal
          open={Boolean(actionState)}
          kind={actionState.kind}
          requestNo={actionState.request.requestNo}
          isPending={mutations.isActing}
          onOpenChange={(o) => !o && onCloseAction()}
          onConfirm={(note) =>
            runLeaveAction(mutations, actionState.request, actionState.kind, note)
          }
        />
      )}
    </>
  )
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

export function LeaveRequestsWorkspace({
  initialEmployeeId,
  initialStatus,
}: Readonly<LeaveRequestsWorkspaceProps>) {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const [pageNumber, setPageNumber] = React.useState(1)
  const [statusFilter, setStatusFilter] = React.useState<string>(initialStatus ?? "ALL")
  const [employeeFilter, setEmployeeFilter] = React.useState<string | null>(
    initialEmployeeId ?? null
  )
  const [leaveTypeFilter, setLeaveTypeFilter] = React.useState<string | null>(null)
  const [dateRange, setDateRange] = React.useState({ fromDate: "", toDate: "" })
  const [composerOpen, setComposerOpen] = React.useState(false)
  const [editingDraft, setEditingDraft] = React.useState<LeaveRequestDto | null>(null)
  const [selectedRequestId, setSelectedRequestId] = React.useState<string | null>(null)
  const [actionState, setActionState] = React.useState<{
    request: LeaveRequestDto
    kind: LeaveActionKind
  } | null>(null)

  const lookups = useLeaveRequestLookups(activeLegalEntityRefId)
  const listQuery = useLeaveRequestsListQuery({
    pageNumber,
    employeeId: employeeFilter,
    leaveTypeId: leaveTypeFilter,
    status: statusFilter === "ALL" ? null : statusFilter,
    fromDate: dateRange.fromDate || undefined,
    toDate: dateRange.toDate || undefined,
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
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={tPeople("people.text_8ddb8c0be1")}
        description={tPeople("people.text_31ab3cd0a4")}
        count={listQuery.paged.totalCount}
        action={
          <Button size="sm" onClick={openCreate}>
            {" "}
            <PlusIcon /> {tPeople("people.text_a3a2cf5d42")}{" "}
          </Button>
        }
      />
      <LeaveRequestsToolbar
        isMobile={isMobile}
        statusFilter={statusFilter}
        employeeFilter={employeeFilter}
        leaveTypeFilter={leaveTypeFilter}
        dateRange={dateRange}
        workerOptions={lookups.workerOptions}
        leaveTypeOptions={lookups.leaveTypeOptions}
        statusOptions={lookups.statusOptions}
        onStatusChange={(v) => {
          setStatusFilter(v)
          setPageNumber(1)
        }}
        onEmployeeChange={(v) => {
          setEmployeeFilter(v)
          setPageNumber(1)
        }}
        onLeaveTypeChange={(v) => {
          setLeaveTypeFilter(v)
          setPageNumber(1)
        }}
        onDateRangeChange={(r) => {
          setDateRange(r)
          setPageNumber(1)
        }}
        onCreate={openCreate}
      />
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">
          <LeaveRequestsListBody
            items={listQuery.paged.items}
            isLoading={listQuery.isLoading}
            isError={listQuery.isError}
            error={listQuery.error}
            workerNameById={lookups.workerNameById}
            leaveTypeNameById={lookups.leaveTypeNameById}
            statusLabels={lookups.statusLabels}
            onRetry={() => void listQuery.refetch()}
            onCreate={openCreate}
            onSelect={setSelectedRequestId}
          />
        </div>
      </ScrollArea>
      <OrgPagination
        pageNumber={listQuery.paged.pageNumber}
        totalPages={listQuery.paged.totalPages}
        totalCount={listQuery.paged.totalCount}
        itemLabel={tPeople("people.text_54faec366d")}
        hasPrevious={listQuery.paged.hasPrevious}
        hasNext={listQuery.paged.hasNext}
        onPageChange={setPageNumber}
      />
      <LeaveRequestsOverlays
        composerOpen={composerOpen}
        editingDraft={editingDraft}
        employeeFilter={employeeFilter}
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
    </div>
  )
}
