import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ActivityIcon, AlertTriangleIcon } from "lucide-react"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InstanceStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { toSafeNumber } from "@/lib/workflows/elsa-api-parsers"
import {
  computeInstanceDurationMs,
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"

export interface InstancesMobileListProps {
  items: WorkflowInstanceSummary[]
  definitionNameById: Map<string, string>
  onPreviewRow: (item: WorkflowInstanceSummary) => void
  onInspectExecution: (instanceId: string) => void
}

export function InstancesMobileList({
  items,
  definitionNameById,
  onPreviewRow,
  onInspectExecution,
}: Readonly<InstancesMobileListProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-col gap-2.5 p-3">
      {items.map((item) => {
        const id = item.id ?? ""
        const defTitle =
          item.name ||
          (item.definitionId ? definitionNameById.get(item.definitionId) : undefined) ||
          item.definitionId ||
          workflowT("workflowsUi.running.defaultRunTitle")
        const incidents = toSafeNumber(item.incidentCount, 0)
        const duration = computeInstanceDurationMs(item.createdAt, item.finishedAt)

        return (
          <div
            key={id}
            className="flex flex-col gap-2.5 rounded-2xl border bg-card p-3.5 shadow-2xs active:bg-accent/40"
          >
            <button
              type="button"
              onClick={() => onPreviewRow(item)}
              className="flex w-full cursor-pointer items-start justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{defTitle}</div>
                <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                  #{id.slice(0, 14)} · v{item.version ?? 1}
                </p>
              </div>
              <div className="shrink-0">
                <InstanceStatusBadge status={item.status} subStatus={item.subStatus} />
              </div>
            </button>

            <div className="flex items-center justify-between gap-2 border-t pt-2.5">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span>{formatRelativeTimestamp(item.createdAt)}</span>
                <span>· {formatDurationMs(duration)}</span>
                {incidents > 0 && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-destructive/40 bg-destructive/10 text-[10px] text-destructive"
                  >
                    <AlertTriangleIcon className="size-2.5" />
                    {incidents}
                  </Badge>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 shrink-0 text-xs"
                onClick={(e) => {
                  e.stopPropagation()
                  onInspectExecution(id)
                }}
              >
                <ActivityIcon className="size-3.5" />
                {workflowT("workflows.text.steps", { defaultValue: "Steps" })}
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
