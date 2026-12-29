import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from "@xyflow/react"
import { cn } from "cn"
import { AlertTriangleIcon, ClockIcon, HelpCircleIcon, XIcon, ZapIcon } from "lucide-react"
import { buildWorkflowEdgePath } from "@/lib/workflows/elsa-edge-routing"
import { resolveEdgeBadgeTone, resolveEdgeStrokeStyle } from "@/lib/workflows/elsa-inspect-styles"
import type { ElsaCanvasEdge } from "@/lib/workflows/workflow-types"

function resolveEdgeIconKind(
  data: ElsaCanvasEdge["data"]
): "fault" | "waiting" | "trigger" | "condition" | null {
  if (!data) return null
  const inspectStatus = data.inspectMeta?.status
  if (data.hasFaultedSubflow || inspectStatus === "faulted") return "fault"
  if (inspectStatus === "waiting") return "waiting"
  if (!data.isStateTransition) return null
  if (data.hasTrigger) return "trigger"
  return data.hasCondition ? "condition" : null
}

function EdgeLeadingIcon({ data }: Readonly<{ data: ElsaCanvasEdge["data"] }>) {
  const kind = resolveEdgeIconKind(data)
  if (kind === "fault") return <AlertTriangleIcon className="size-2.5 shrink-0 text-destructive" />
  if (kind === "waiting")
    return <ClockIcon className="size-2.5 shrink-0 text-sky-600 dark:text-sky-400" />
  if (kind === "trigger") return <ZapIcon className="size-2.5 shrink-0 text-emerald-500" />
  if (kind === "condition") return <HelpCircleIcon className="size-2.5 shrink-0 text-amber-500" />
  return null
}

function EdgeBadgeContent({
  data,
  label,
}: Readonly<{
  data: ElsaCanvasEdge["data"]
  label: string
}>) {
  const stepOrder = data?.inspectMeta?.stepOrder
  const firedCount = data?.inspectMeta?.firedCount ?? 0
  return (
    <>
      {stepOrder !== undefined && (
        <span className="rounded bg-emerald-500/20 px-1 font-mono text-[9px] font-bold">
          #{stepOrder}
        </span>
      )}
      <EdgeLeadingIcon data={data} />
      <span className="truncate">{label}</span>
      {firedCount > 1 && (
        <span className="rounded bg-foreground/10 px-1 font-mono text-[9px] font-bold">
          ×{firedCount}
        </span>
      )}
    </>
  )
}

function resolvePillClass(data: ElsaCanvasEdge["data"], selected: boolean): string {
  const interactive = Boolean(data?.isStateTransition || data?.onSelectEdge)
  const tone = resolveEdgeBadgeTone({
    inspect: data?.inspectMeta,
    selected,
    isExecuted: Boolean(data?.isExecutedPath),
    hasFault: Boolean(data?.hasFaultedSubflow),
  })
  return cn(
    "inline-flex max-w-[184px] items-center gap-1 rounded-md border bg-card/95 px-1.5 py-0.5 text-[10px] font-semibold shadow-2xs backdrop-blur-xs transition-all",
    interactive && "cursor-pointer",
    tone
  )
}

function EdgeBadgePill({
  id,
  data,
  selected,
}: Readonly<{
  id: string
  data: ElsaCanvasEdge["data"]
  selected: boolean
}>) {
  const label = data?.inspectMeta?.displayLabel ?? data?.portLabel ?? ""
  const onSelectEdge = data?.onSelectEdge
  const className = resolvePillClass(data, selected)

  if (!onSelectEdge) {
    return (
      <span title={label} className={className}>
        <EdgeBadgeContent data={data} label={label} />
      </span>
    )
  }
  return (
    <button
      type="button"
      title={label}
      onClick={(e) => {
        e.stopPropagation()
        onSelectEdge(id)
      }}
      className={className}
    >
      <EdgeBadgeContent data={data} label={label} />
    </button>
  )
}

function resolveOverlayVisibility(data: ElsaCanvasEdge["data"], selected: boolean) {
  if (!data) return { showLabel: false, showDelete: false, elevated: selected }
  const hasLabel = Boolean(data.inspectMeta?.displayLabel || data.portLabel)
  const canDelete = !data.readOnly && !data.isSequenceLink && Boolean(data.onDeleteEdge)
  return {
    showLabel: Boolean(data.showPortLabel && hasLabel),
    showDelete: selected && canDelete,
    elevated: selected || Boolean(data.inspectMeta?.isHovered),
  }
}

function EdgeOverlayContainer({
  id,
  labelX,
  labelY,
  data,
  selected,
}: Readonly<{
  id: string
  labelX: number
  labelY: number
  data: ElsaCanvasEdge["data"]
  selected: boolean
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { showLabel, showDelete, elevated } = resolveOverlayVisibility(data, selected)
  if (!showLabel && !showDelete) return null

  return (
    <EdgeLabelRenderer>
      <div
        style={{
          position: "absolute",
          transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          pointerEvents: "all",
        }}
        className={cn("nodrag nopan flex items-center gap-1", elevated ? "z-30" : "hover:z-20")}
      >
        {showLabel && <EdgeBadgePill id={id} data={data} selected={selected} />}
        {showDelete && (
          <button
            type="button"
            aria-label={workflowT("workflows.text.delete_connection", {
              defaultValue: "Delete connection",
            })}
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
  const isSelected = Boolean(selected)
  const {
    path: edgePath,
    labelX,
    labelY,
  } = buildWorkflowEdgePath({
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

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={resolveEdgeStrokeStyle(data, isSelected)}
      />
      <EdgeOverlayContainer
        id={id}
        labelX={labelX}
        labelY={labelY}
        data={data}
        selected={isSelected}
      />
    </>
  )
})
