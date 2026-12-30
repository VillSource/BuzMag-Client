import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { PaperclipIcon } from "lucide-react"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import { OrgDetailRow } from "@/components/organization/shared/org-list-primitives"
import type { LeaveActionKind } from "@/components/people/leave/requests/leave-request-action-modal"
import {
  AttachmentBadge,
  RequestActionsBar,
  RequestDaysSection,
} from "@/components/people/leave/requests/leave-request-detail-sections"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  useLeaveDayPortionOptions,
  useLeaveRequestStatusOptions,
  useLeaveUnitTypeOptions,
  useWorkflowDispatchStatusOptions,
} from "@/hooks/use-leave-options"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"
import { formatLeaveUnits, getLeaveStatusClassName } from "@/lib/people/leave-helpers"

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

export function RequestDetailBody(
  props: Readonly<LeaveRequestDetailPanelProps & { request: LeaveRequestDto }>
) {
  const { t } = useTranslation()
  const { request, workerName, leaveTypeName } = props
  const statusEnum = useLeaveRequestStatusOptions()
  const portionEnum = useLeaveDayPortionOptions()
  const unitEnum = useLeaveUnitTypeOptions()
  const dispatchEnum = useWorkflowDispatchStatusOptions()
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <RequestActionsBar
          request={request}
          isActing={props.isActing}
          onEditDraft={() => props.onEditDraft(request)}
          onSubmitDraft={() => props.onSubmitDraft(request)}
          onTriggerAction={(kind) => props.onTriggerAction(request, kind)}
        />
        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow
            label={t("people.text_bae7d5be70")}
            value={
              <Badge variant="outline" className={cn(getLeaveStatusClassName(request.status))}>
                {getOptionLabel(statusEnum.labelMap, request.status)}
              </Badge>
            }
          />
          <OrgDetailRow
            label={t("people.text_99edd8c8e6")}
            value={workerName ?? request.employeeRefId}
          />
          <OrgDetailRow
            label={t("people.text_a83a577b10")}
            value={leaveTypeName ?? request.leaveTypeRefId}
          />
          <OrgDetailRow
            label={t("people.text_170a28a9db")}
            value={`${request.startDate.slice(0, 10)} → ${request.endDate.slice(0, 10)}`}
          />
          <OrgDetailRow
            label={t("people.text_63b4f99a0b")}
            value={getOptionLabel(portionEnum.labelMap, request.portion)}
          />
          <OrgDetailRow
            label={t("people.text_18d75d05bc")}
            value={formatLeaveUnits(
              request.totalUnits,
              getOptionLabel(unitEnum.labelMap, request.unitType)
            )}
          />
          <OrgDetailRow label={t("people.text_f08e02801b")} value={String(request.policyYear)} />
          <OrgDetailRow label={t("people.text_f219cc0614")} value={request.reason || "—"} />
          {request.externalWorkflowStatus && (
            <OrgDetailRow
              label={t("people.text_f736638625")}
              value={getOptionLabel(dispatchEnum.labelMap, request.externalWorkflowStatus)}
            />
          )}
        </div>
        {request.attachmentRefs.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <PaperclipIcon className="size-3.5" />
              {t("people.text_d143ba1596")}
              {request.attachmentRefs.length})
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {request.attachmentRefs.map((ref) => (
                <AttachmentBadge key={ref} fileId={ref} />
              ))}
            </div>
          </section>
        )}
        <RequestDaysSection request={request} />
      </div>
    </ScrollArea>
  )
}
