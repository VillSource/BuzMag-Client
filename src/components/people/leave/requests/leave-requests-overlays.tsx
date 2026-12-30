import "@/lib/i18n"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import {
  LeaveRequestActionModal,
  type LeaveActionKind,
} from "@/components/people/leave/requests/leave-request-action-modal"
import { LeaveRequestComposerModal } from "@/components/people/leave/requests/leave-request-composer-modal"
import { LeaveRequestDetailPanel } from "@/components/people/leave/requests/leave-request-detail-panel"
import type { useLeaveRequestMutations } from "@/hooks/use-people-leave-requests"
import type { useLeaveTypesQuery } from "@/hooks/use-people-leave-setup"
import type { usePeopleWorkerOptions } from "@/hooks/use-people-lookups"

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

export function LeaveRequestsOverlays({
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
