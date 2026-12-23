import * as React from "react"
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from "@xyflow/react"
import { cn } from "cn"
import { AlertTriangleIcon, HelpCircleIcon, XIcon, ZapIcon } from "lucide-react"
import { buildWorkflowEdgePath } from "@/lib/workflows/elsa-edge-routing"
import type { ElsaCanvasEdge } from "@/lib/workflows/workflow-types"

function resolveEdgeStroke(
  isRunning: boolean,
  isExecuted: boolean,
  selected?: boolean,
  hasFault?: boolean
): string | undefined {
  if (hasFault) return "var(--destructive)"
  if (isRunning) return "#0ea5e9"
  if (isExecuted) return "#10b981"
  return selected ? "var(--primary)" : undefined
}

function resolveBadgeClass(
  selected: boolean | undefined,
  isExecuted: boolean,
  isStateTransition: boolean,
  hasFault?: boolean
): string {
  const base = isStateTransition ? "cursor-pointer " : ""
  if (hasFault) {
    return `${base}border-destructive/60 bg-destructive/10 text-destructive`
  }
  if (selected) {
    return `${base}border-primary bg-primary/10 text-primary ring-1 ring-primary/30`
  }
  if (isExecuted) {
    return `${base}border-emerald-500/40 text-emerald-700 dark:text-emerald-300`
  }
  return `${base}border-border text-muted-foreground hover:border-primary/40 hover:text-foreground`
}

function EdgeBadgePill({
  label,
  selected,
  isExecuted,
  isStateTransition,
  hasTrigger,
  hasCondition,
  hasFault,
  onClick,
}: {
  label?: string
  selected?: boolean
  isExecuted: boolean
  isStateTransition: boolean
  hasTrigger: boolean
  hasCondition: boolean
  hasFault?: boolean
  onClick?: (e: React.MouseEvent) => void
}) {
  const className = cn(
    "inline-flex max-w-[148px] items-center gap-1 truncate rounded-md border bg-card/95 px-1.5 py-0.5 text-[10px] font-semibold shadow-2xs backdrop-blur-xs transition-colors",
    resolveBadgeClass(selected, isExecuted, isStateTransition || Boolean(onClick), hasFault)
  )
  const content = (
    <>
      {hasFault && <AlertTriangleIcon className="size-2.5 shrink-0 text-destructive" />}
      {isStateTransition && hasTrigger && !hasFault && (
        <ZapIcon className="size-2.5 shrink-0 text-emerald-500" />
      )}
      {isStateTransition && hasCondition && !hasFault && (
        <HelpCircleIcon className="size-2.5 shrink-0 text-amber-500" />
      )}
      <span className="truncate">{label}</span>
    </>
  )
  if (onClick) {
    return (
      <button type="button" title={label} onClick={onClick} className={className}>
        {content}
      </button>
    )
  }
  return (
    <span title={label} className={className}>
      {content}
    </span>
  )
}

function resolveBadgeProps(
  id: string,
  data: ElsaCanvasEdge["data"],
  visual: ReturnType<typeof resolveEdgeVisualFlags>
) {
  const onSelectEdge = data?.onSelectEdge
  return {
    label: data?.portLabel,
    selected: visual.selected,
    isExecuted: visual.isExecuted,
    isStateTransition: Boolean(data?.isStateTransition),
    hasTrigger: Boolean(data?.hasTrigger),
    hasCondition: Boolean(data?.hasCondition),
    hasFault: Boolean(data?.hasFaultedSubflow),
    onClick: onSelectEdge
      ? (e: React.MouseEvent) => {
          e.stopPropagation()
          onSelectEdge(id)
        }
      : undefined,
  }
}

function EdgeFloatingOverlay({
  id,
  labelX,
  labelY,
  data,
  visual,
}: {
  id: string
  labelX: number
  labelY: number
  data: ElsaCanvasEdge["data"]
  visual: ReturnType<typeof resolveEdgeVisualFlags>
}) {
  if (!visual.showLabel && !visual.showDelete) return null
  return (
    <EdgeLabelRenderer>
      <div
        style={{
          position: "absolute",
          transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          pointerEvents: "all",
        }}
        className={cn(
          "nodrag nopan flex items-center gap-1",
          visual.selected ? "z-30" : "hover:z-20"
        )}
      >
        {visual.showLabel && <EdgeBadgePill {...resolveBadgeProps(id, data, visual)} />}
        {visual.showDelete && (
          <button
            type="button"
            aria-label="Delete connection"
            onClick={(e) => {
              e.stopPropagation()
              data?.onDeleteEdge?.(id)
            }}
            className="flex size-5 items-center justify-center rounded-full border border-destructive/40 bg-card text-destructive shadow-xs transition-colors hover:bg-destructive hover:text-white"
          >
            <XIcon className="size-3" />
          </button>
        )}
      </div>
    </EdgeLabelRenderer>
  )
}

function resolveStrokeWidth(isRunning: boolean, isExecuted: boolean, selected: boolean): number {
  if (isRunning) return 2.5
  return selected || isExecuted ? 2.2 : 1.75
}

function isDimmedRunStateEdge(
  edgeData: NonNullable<ElsaCanvasEdge["data"]>,
  isSelected: boolean
): boolean {
  if (!edgeData.readOnly || !edgeData.isStateTransition) return false
  return !(
    edgeData.isExecutedPath ||
    edgeData.isActiveRunningPath ||
    edgeData.hasFaultedSubflow ||
    isSelected
  )
}

function resolveEdgeVisualFlags(
  data: ElsaCanvasEdge["data"],
  selected?: boolean
) {
  const edgeData = data ?? {}
  const isSelected = Boolean(selected)
  const isExecuted = Boolean(edgeData.isExecutedPath)
  const isRunning = Boolean(edgeData.isActiveRunningPath)
  const hasFault = Boolean(edgeData.hasFaultedSubflow)
  const canDelete = !edgeData.readOnly && !edgeData.isSequenceLink && Boolean(edgeData.onDeleteEdge)
  return {
    selected: isSelected,
    isExecuted,
    isDimmedRunEdge: isDimmedRunStateEdge(edgeData, isSelected),
    showLabel: Boolean(edgeData.showPortLabel && edgeData.portLabel),
    showDelete: isSelected && canDelete,
    strokeWidth: resolveStrokeWidth(isRunning, isExecuted || hasFault, isSelected),
    stroke: resolveEdgeStroke(isRunning, isExecuted, isSelected, hasFault),
  }
}

export const ElsaDeletableEdge = React.memo(function ElsaDeletableEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  markerEnd,
  data,
}: EdgeProps<ElsaCanvasEdge>) {
  const { path: edgePath, labelX, labelY } = buildWorkflowEdgePath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    portIndex: data?.portIndex,
    portCount: data?.portCount,
    isStateTransition: Boolean(data?.isStateTransition),
    elkRoute: data?.elkRoute,
  })
  const visual = resolveEdgeVisualFlags(data, selected)

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          strokeWidth: visual.strokeWidth,
          stroke: visual.stroke,
          strokeDasharray: visual.isDimmedRunEdge ? "5 4" : undefined,
          opacity: visual.isDimmedRunEdge ? 0.45 : undefined,
        }}
      />
      <EdgeFloatingOverlay
        id={id}
        labelX={labelX}
        labelY={labelY}
        data={data}
        visual={visual}
      />
    </>
  )
})
