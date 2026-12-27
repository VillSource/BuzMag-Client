import { useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import {
  CheckIcon,
  DownloadIcon,
  ExternalLinkIcon,
  PaperclipIcon,
  PencilIcon,
  RotateCcwIcon,
  SendIcon,
  XIcon,
} from "lucide-react"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import {
  OrgDetailRow,
  OrgDetailSkeleton,
  OrgErrorState,
} from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import type { LeaveActionKind } from "@/components/people/leave/requests/leave-request-action-modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/toast"
import {
  useFileMetadataDetailQuery,
  useFilesDownloadMutation,
} from "@/hooks/use-files-queries"
import {
  useLeaveDayPortionOptions,
  useLeaveRequestStatusOptions,
  useLeaveUnitTypeOptions,
  useWorkflowDispatchStatusOptions,
} from "@/hooks/use-leave-options"
import {
  getOptionLabel,
  useEffectiveDayTypeOptions,
} from "@/hooks/use-time-attendance-options"
import { formatApiErrorMessage } from "@/lib/files/file-api-parsers"
import {
  formatLeaveUnits,
  getLeaveStatusClassName,
} from "@/lib/people/leave-helpers"

export interface LeaveRequestDetailPanelProps {
  open: boolean
  request: LeaveRequestDto | null
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  workerName?: string
  leaveTypeName?: string
  isActing: boolean
  onOpenChange: (open: boolean) => void
  onEditDraft: (request: LeaveRequestDto) => void
  onSubmitDraft: (request: LeaveRequestDto) => void
  onTriggerAction: (request: LeaveRequestDto, kind: LeaveActionKind) => void
}

function AttachmentBadge({ fileId }: Readonly<{ fileId: string }>) {
  const metaQuery = useFileMetadataDetailQuery(fileId)
  const downloadMutation = useFilesDownloadMutation()
  const label = metaQuery.data?.originalFileName ?? fileId

  const handleDownload = async () => {
    try {
      await downloadMutation.mutateAsync({
        id: fileId,
        originalFileName: label,
        publicUrl: metaQuery.data?.publicUrl ?? null,
      })
    } catch (err) {
      toast.add({
        type: "error",
        title: "Download failed",
        description: formatApiErrorMessage(err, "Could not download file."),
      })
    }
  }

  return (
    <Button
      type="button"
      size="xs"
      variant="secondary"
      disabled={downloadMutation.isPending}
      onClick={() => void handleDownload()}
      className="max-w-56"
    >
      <DownloadIcon className="size-3 shrink-0" />
      <span className="truncate">{label}</span>
    </Button>
  )
}

function RequestActionsBar({
  request,
  isActing,
  onEditDraft,
  onSubmitDraft,
  onTriggerAction,
}: Readonly<{
  request: LeaveRequestDto
  isActing: boolean
  onEditDraft: () => void
  onSubmitDraft: () => void
  onTriggerAction: (kind: LeaveActionKind) => void
}>) {
  const navigate = useNavigate()
  const canEdit = request.status === "DRAFT" || request.status === "RETURNED"
  const hasWorkflow = Boolean(request.currentWorkflowInstanceId)
  const canDecide = request.status === "SUBMITTED" && hasWorkflow
  const canCancel = request.status === "SUBMITTED" || request.status === "APPROVED"

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canEdit && (
        <>
          <Button size="sm" variant="outline" disabled={isActing} onClick={onEditDraft}><PencilIcon />Edit</Button>
          <Button size="sm" disabled={isActing} onClick={onSubmitDraft}><SendIcon />Submit</Button>
        </>
      )}
      {canDecide && (
        <>
          <Button size="sm" disabled={isActing} onClick={() => onTriggerAction("approve")}><CheckIcon />Approve</Button>
          <Button size="sm" variant="outline" disabled={isActing} onClick={() => onTriggerAction("return")}><RotateCcwIcon />Return</Button>
          <Button size="sm" variant="destructive" disabled={isActing} onClick={() => onTriggerAction("reject")}><XIcon />Reject</Button>
        </>
      )}
      {canCancel && (
        <Button size="sm" variant="ghost" disabled={isActing} onClick={() => onTriggerAction("cancel")}>Cancel Request</Button>
      )}
      {request.currentWorkflowInstanceId && (
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            void navigate({
              to: "/workflows/running/$instanceId",
              params: { instanceId: request.currentWorkflowInstanceId! },
            })
          }
        >
          <ExternalLinkIcon />Workflow
        </Button>
      )}
    </div>
  )
}

function RequestDetailBody(props: Readonly<LeaveRequestDetailPanelProps & { request: LeaveRequestDto }>) {
  const { request, workerName, leaveTypeName } = props
  const statusEnum = useLeaveRequestStatusOptions()
  const portionEnum = useLeaveDayPortionOptions()
  const unitEnum = useLeaveUnitTypeOptions()
  const dayTypeEnum = useEffectiveDayTypeOptions()
  const dispatchEnum = useWorkflowDispatchStatusOptions()
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <RequestActionsBar
          request={request}
          isActing={props.isActing}
          onEditDraft={() => props.onEditDraft(request)}
          onSubmitDraft={() => props.onSubmitDraft(request)}
          onTriggerAction={(k) => props.onTriggerAction(request, k)}
        />
        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow label="Status" value={<Badge variant="outline" className={cn(getLeaveStatusClassName(request.status))}>{getOptionLabel(statusEnum.labelMap, request.status)}</Badge>} />
          <OrgDetailRow label="Worker" value={workerName ?? request.employeeRefId} />
          <OrgDetailRow label="Leave Type" value={leaveTypeName ?? request.leaveTypeRefId} />
          <OrgDetailRow label="Period" value={`${request.startDate.slice(0, 10)} → ${request.endDate.slice(0, 10)}`} />
          <OrgDetailRow label="Portion" value={getOptionLabel(portionEnum.labelMap, request.portion)} />
          <OrgDetailRow label="Total Units" value={formatLeaveUnits(request.totalUnits, getOptionLabel(unitEnum.labelMap, request.unitType))} />
          <OrgDetailRow label="Policy Year" value={String(request.policyYear)} />
          <OrgDetailRow label="Reason" value={request.reason || "—"} />
          {request.externalWorkflowStatus && <OrgDetailRow label="Workflow Status" value={getOptionLabel(dispatchEnum.labelMap, request.externalWorkflowStatus)} />}
        </div>
        {request.attachmentRefs.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <PaperclipIcon className="size-3.5" />Attachments ({request.attachmentRefs.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {request.attachmentRefs.map((ref) => <AttachmentBadge key={ref} fileId={ref} />)}
            </div>
          </section>
        )}
        {request.days.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Day Breakdown ({request.days.length})</h4>
            <div className="divide-y rounded-lg border">
              {request.days.map((d) => (
                <div key={`${d.leaveDate}-${d.portion}`} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <span className="font-mono">{d.leaveDate.slice(0, 10)}</span>
                  <span className="text-muted-foreground">{getOptionLabel(dayTypeEnum.labelMap, d.resolvedDayType)}</span>
                  <Badge variant={d.wasCounted ? "secondary" : "outline"}>{d.wasCounted ? `${d.deductedUnits} deducted` : "Not counted"}</Badge>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </ScrollArea>
  )
}

function DetailPanelViewport(props: Readonly<LeaveRequestDetailPanelProps>) {
  const { request, isLoading, isError, onRetry } = props
  if (isLoading && !request) {
    return <OrgDetailSkeleton tabs={1} rows={7} />
  }
  if (isError && !request) {
    return (
      <OrgErrorState
        title="Could not load leave request"
        description="Try again."
        onRetry={onRetry ?? (() => {})}
      />
    )
  }
  if (!request) {
    return null
  }
  return <RequestDetailBody {...props} request={request} />
}

export function LeaveRequestDetailPanel(props: Readonly<LeaveRequestDetailPanelProps>) {
  const { open, request, workerName } = props
  return (
    <OrgResponsivePanel
      open={open}
      onOpenChange={props.onOpenChange}
      title={request?.requestNo ?? "Leave Request"}
      description={workerName ?? request?.employeeRefId}
      desktopMaxWidthClass="sm:max-w-lg"
    >
      <DetailPanelViewport {...props} />
    </OrgResponsivePanel>
  )
}
