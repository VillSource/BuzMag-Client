import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { useNavigate } from "@tanstack/react-router"
import {
  CheckIcon,
  DownloadIcon,
  ExternalLinkIcon,
  PencilIcon,
  RotateCcwIcon,
  SendIcon,
  XIcon,
} from "lucide-react"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import type { LeaveActionKind } from "@/components/people/leave/requests/leave-request-action-modal"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { useFileMetadataDetailQuery, useFilesDownloadMutation } from "@/hooks/use-files-queries"
import { getOptionLabel, useEffectiveDayTypeOptions } from "@/hooks/use-time-attendance-options"
import { formatApiErrorMessage } from "@/lib/files/file-api-parsers"

export function AttachmentBadge({ fileId }: Readonly<{ fileId: string }>) {
  const { t } = useTranslation()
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
        title: t("peopleUi.leaveRequests.attachments.downloadFailedTitle"),
        description: formatApiErrorMessage(
          err,
          t("peopleUi.leaveRequests.attachments.downloadFailedDescription")
        ),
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

export function RequestActionsBar({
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
  const { t } = useTranslation()
  const navigate = useNavigate()
  const canEdit = request.status === "DRAFT" || request.status === "RETURNED"
  const hasWorkflow = Boolean(request.currentWorkflowInstanceId)
  const canDecide = request.status === "SUBMITTED" && hasWorkflow
  const canCancel = request.status === "SUBMITTED" || request.status === "APPROVED"
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canEdit && (
        <>
          <Button size="sm" variant="outline" disabled={isActing} onClick={onEditDraft}>
            <PencilIcon />
            {t("people.text_5301648dcf")}
          </Button>
          <Button size="sm" disabled={isActing} onClick={onSubmitDraft}>
            <SendIcon />
            {t("people.text_2dacf65959")}
          </Button>
        </>
      )}
      {canDecide && (
        <>
          <Button size="sm" disabled={isActing} onClick={() => onTriggerAction("approve")}>
            <CheckIcon />
            {t("people.text_7b2c7f146a")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isActing}
            onClick={() => onTriggerAction("return")}
          >
            <RotateCcwIcon />
            {t("people.text_24f096b221")}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={isActing}
            onClick={() => onTriggerAction("reject")}
          >
            <XIcon />
            {t("people.text_2b03b59293")}
          </Button>
        </>
      )}
      {canCancel && (
        <Button
          size="sm"
          variant="ghost"
          disabled={isActing}
          onClick={() => onTriggerAction("cancel")}
        >
          {t("people.text_84d8abf9ae")}
        </Button>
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
          <ExternalLinkIcon />
          {t("people.text_d7a484140f")}
        </Button>
      )}
    </div>
  )
}

export function RequestDaysSection({ request }: Readonly<{ request: LeaveRequestDto }>) {
  const { t } = useTranslation()
  const dayTypeEnum = useEffectiveDayTypeOptions()
  if (request.days.length === 0) return null
  return (
    <section className="flex flex-col gap-1.5">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t("people.text_74eeac0048")}
        {request.days.length})
      </h4>
      <div className="divide-y rounded-lg border">
        {request.days.map((day) => (
          <div
            key={`${day.leaveDate}-${day.portion}`}
            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
          >
            <span className="font-mono">{day.leaveDate.slice(0, 10)}</span>
            <span className="text-muted-foreground">
              {getOptionLabel(dayTypeEnum.labelMap, day.resolvedDayType)}
            </span>
            <Badge variant={day.wasCounted ? "secondary" : "outline"}>
              {day.wasCounted
                ? `${day.deductedUnits} ${t("people.conditional.deducted")}`
                : t("people.conditional.notCounted")}
            </Badge>
          </div>
        ))}
      </div>
    </section>
  )
}
