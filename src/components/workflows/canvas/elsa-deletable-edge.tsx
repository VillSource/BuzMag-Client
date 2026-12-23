import * as React from "react"
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from "@xyflow/react"
import { cn } from "cn"
import { XIcon } from "lucide-react"
import { buildWorkflowEdgePath } from "@/lib/workflows/elsa-edge-routing"
import type { ElsaCanvasEdge } from "@/lib/workflows/workflow-types"

function resolveEdgeStroke(
  isRunning: boolean,
  isExecuted: boolean,
  selected?: boolean
): string | undefined {
  if (isRunning) return "#0ea5e9"
  if (isExecuted) return "#10b981"
  return selected ? "var(--primary)" : undefined
}

function EdgeFloatingOverlay({
  id,
  labelX,
  labelY,
  portLabel,
  showLabel,
  showDelete,
  isExecuted,
  onDeleteEdge,
}: {
  id: string
  labelX: number
  labelY: number
  portLabel?: string
  showLabel: boolean
  showDelete: boolean
  isExecuted: boolean
  onDeleteEdge?: (edgeId: string) => void
}) {
  if (!showLabel && !showDelete) {
    return null
  }
  return (
    <EdgeLabelRenderer>
      <div
        style={{
          position: "absolute",
          transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          pointerEvents: "all",
        }}
        className="nodrag nopan flex items-center gap-1"
      >
        {showLabel && (
          <span
            title={portLabel}
            className={cn(
              "max-w-[124px] truncate rounded-md border bg-card/95 px-1.5 py-0.5 text-[10px] font-semibold shadow-2xs backdrop-blur-xs",
              isExecuted
                ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                : "border-border text-muted-foreground"
            )}
          >
            {portLabel}
          </span>
        )}
        {showDelete && (
          <button
            type="button"
            aria-label="Delete connection"
            onClick={(e) => {
              e.stopPropagation()
              onDeleteEdge?.(id)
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

function resolveEdgeVisualFlags(
  data: ElsaCanvasEdge["data"],
  selected?: boolean
) {
  const edgeData = data ?? {}
  const isExecuted = Boolean(edgeData.isExecutedPath)
  const isRunning = Boolean(edgeData.isActiveRunningPath)
  const showLabel = Boolean(edgeData.showPortLabel && edgeData.portLabel)
  const canDelete = !edgeData.readOnly && Boolean(edgeData.onDeleteEdge)
  const showDelete = Boolean(selected) && canDelete
  const strokeWidth = selected || isExecuted ? 2.2 : 1.75
  return {
    isExecuted,
    showLabel,
    showDelete,
    strokeWidth,
    stroke: resolveEdgeStroke(isRunning, isExecuted, selected),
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
    elkRoute: data?.elkRoute,
  })
  const visual = resolveEdgeVisualFlags(data, selected)

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{ strokeWidth: visual.strokeWidth, stroke: visual.stroke }}
      />
      <EdgeFloatingOverlay
        id={id}
        labelX={labelX}
        labelY={labelY}
        portLabel={data?.portLabel}
        showLabel={visual.showLabel}
        showDelete={visual.showDelete}
        isExecuted={visual.isExecuted}
        onDeleteEdge={data?.onDeleteEdge}
      />
    </>
  )
})
