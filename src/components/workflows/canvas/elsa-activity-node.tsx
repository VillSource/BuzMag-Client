import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { Handle, type NodeProps, Position } from "@xyflow/react"
import { cn } from "cn"
import {
  AlertTriangleIcon,
  BookmarkIcon,
  CheckCircle2Icon,
  Loader2Icon,
  ZapIcon,
} from "lucide-react"
import {
  ActivityBottomPorts,
  HorizontalMultiPortList,
} from "@/components/workflows/canvas/elsa-activity-ports"
import {
  InspectOrderChip,
  InspectStatusPill,
} from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { CategoryIcon } from "@/components/workflows/shared/workflow-status-badges"
import { resolveInspectCardClass } from "@/lib/workflows/elsa-inspect-styles"
import { formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import type { ActivityExecutionOverlay, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

const EXECUTION_RING_BY_STATUS: Partial<Record<string, string>> = {
  Faulted: "border-destructive ring-2 ring-destructive/30",
  Running: "border-sky-500 ring-2 ring-sky-500/35",
}

function resolveExecutionRingClass(
  execution?: ActivityExecutionOverlay,
  isSelected?: boolean
): string {
  const statusRing = execution?.status ? EXECUTION_RING_BY_STATUS[execution.status] : undefined
  if (statusRing) return statusRing
  if (execution?.hasBookmarks) {
    return "border-amber-500 ring-2 ring-amber-500/30"
  }
  if (execution?.status === "Completed") {
    return isSelected ? "border-emerald-500 ring-2 ring-primary/40" : "border-emerald-500/70"
  }
  return isSelected
    ? "border-primary ring-2 ring-primary/30"
    : "border-border hover:border-foreground/30"
}

function ExecutionOverlayFooter({
  execution,
}: Readonly<{
  execution: ActivityExecutionOverlay
}>) {
  const { t: _resumeT } = useResumeTranslation()
  return (
    <div className="flex items-center justify-between gap-2 border-t bg-muted/40 px-3 py-1.5 text-[11px]">
      <div className="flex items-center gap-1.5 font-medium">
        {execution.status === "Faulted" && (
          <AlertTriangleIcon className="size-3.5 text-destructive" />
        )}
        {execution.status === "Running" && (
          <Loader2Icon className="size-3.5 animate-spin text-sky-500" />
        )}
        {execution.status === "Completed" && (
          <CheckCircle2Icon className="size-3.5 text-emerald-500" />
        )}
        <span>{execution.status}</span>
        {execution.hasBookmarks && (
          <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1 text-[10px] text-amber-700 dark:text-amber-300">
            <BookmarkIcon className="size-2.5" />
            {_resumeT("workflows.text.resume_34dbd5c4c8", { defaultValue: "Wait" })}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {execution.durationMs !== null && execution.durationMs !== undefined && (
          <span>{formatDurationMs(execution.durationMs)}</span>
        )}
        <span className="rounded-full bg-background px-1.5 py-0.2 font-mono text-[10px] font-semibold text-foreground shadow-2xs ring-1 ring-border">
          ×{execution.executionCount}
        </span>
      </div>
    </div>
  )
}

export const ElsaActivityNode = React.memo(function ElsaActivityNode({
  data,
  selected,
  targetPosition = Position.Left,
  sourcePosition = Position.Right,
}: NodeProps<ElsaCanvasNode>) {
  const {
    label,
    subtitle,
    categoryVisual,
    hasTargetPort,
    outputPorts,
    canStartWorkflow,
    execution,
    inspectMeta,
    isHighlightedStep,
  } = data
  const { t: _resumeT } = useResumeTranslation()

  const isHorizontal = sourcePosition === Position.Right
  const highlighted = Boolean(selected || isHighlightedStep)
  const cardClass = inspectMeta
    ? resolveInspectCardClass({ meta: inspectMeta, highlighted })
    : resolveExecutionRingClass(execution, highlighted)

  return (
    <div
      className={cn(
        "group relative w-[256px] rounded-xl border bg-card text-card-foreground shadow-sm transition-all",
        cardClass
      )}
    >
      {hasTargetPort && (
        <Handle
          key={`In-${targetPosition}`}
          id="In"
          type="target"
          position={targetPosition}
          className="!size-3 !rounded-full !border-2 !border-muted-foreground !bg-background transition-transform hover:scale-125"
        />
      )}

      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-t-[11px] border-b px-3 py-1.5",
          categoryVisual.headerBgClass
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <CategoryIcon
            iconKey={categoryVisual.iconKey}
            className={cn("size-3.5 shrink-0", categoryVisual.iconTextClass)}
          />
          <span className="truncate text-[11px] font-medium text-muted-foreground">
            {categoryVisual.categoryLabel}
          </span>
        </div>
        {inspectMeta ? (
          <div className="flex shrink-0 items-center gap-1">
            <InspectOrderChip
              visitOrder={inspectMeta.visitOrder}
              visitCount={inspectMeta.visitCount}
            />
            <InspectStatusPill status={inspectMeta.status} compact />
          </div>
        ) : (
          canStartWorkflow && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              <ZapIcon className="size-2.5" />
              {_resumeT("workflows.text.trigger")}
            </span>
          )
        )}
      </div>

      <div className="flex items-start justify-between gap-2 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold leading-snug">{label}</div>
          <div className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
            {subtitle}
          </div>
        </div>
        {isHorizontal && <HorizontalMultiPortList outputPorts={outputPorts} />}
      </div>

      {execution && <ExecutionOverlayFooter execution={execution} />}
      <ActivityBottomPorts
        outputPorts={outputPorts}
        sourcePosition={sourcePosition}
        isHorizontal={isHorizontal}
      />
    </div>
  )
})
