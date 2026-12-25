import type * as React from "react"
import { cn } from "cn"
import type {
  EdgeInspectMeta,
  ElsaCanvasEdge,
  InspectEdgeStatus,
  InspectExecutionStatus,
  NodeInspectMeta,
} from "@/lib/workflows/workflow-types"

export const INSPECT_STATUS_STYLES: Record<
  InspectExecutionStatus,
  {
    label: string
    accentClass: string
    cardClass: string
    pillClass: string
    iconClass: string
  }
> = {
  completed: {
    label: "Done",
    accentClass: "bg-emerald-500",
    cardClass: "border-emerald-500/55 bg-card shadow-xs",
    pillClass:
      "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    iconClass: "text-emerald-500",
  },
  waiting: {
    label: "Waiting here",
    accentClass: "bg-sky-500",
    cardClass: "border-sky-500 bg-card ring-2 ring-sky-500/35 shadow-md",
    pillClass:
      "border-sky-500/45 bg-sky-500/15 text-sky-700 dark:text-sky-300",
    iconClass: "text-sky-500",
  },
  running: {
    label: "Running",
    accentClass: "bg-sky-500",
    cardClass: "border-sky-500 bg-card ring-2 ring-sky-500/35 shadow-md",
    pillClass: "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300",
    iconClass: "text-sky-500",
  },
  faulted: {
    label: "Failed",
    accentClass: "bg-destructive",
    cardClass: "border-destructive bg-card ring-2 ring-destructive/30 shadow-md",
    pillClass: "border-destructive/45 bg-destructive/12 text-destructive",
    iconClass: "text-destructive",
  },
  unreached: {
    label: "Not reached",
    accentClass: "bg-muted-foreground/25",
    cardClass: "border-border/80 bg-card/80 opacity-55 hover:opacity-95",
    pillClass: "border-border bg-muted/60 text-muted-foreground",
    iconClass: "text-muted-foreground",
  },
}

export function resolveInspectAccentClass(status: InspectExecutionStatus): string {
  return INSPECT_STATUS_STYLES[status].accentClass
}

export function resolveInspectCardClass(options: {
  meta: NodeInspectMeta
  highlighted: boolean
}): string {
  const { meta, highlighted } = options
  const base = INSPECT_STATUS_STYLES[meta.status].cardClass
  if (highlighted) {
    return cn(base, "opacity-100 border-primary ring-2 ring-primary/40 shadow-md")
  }
  if (meta.isHovered) {
    return cn(base, "opacity-100 ring-2 ring-primary/50 scale-[1.01] shadow-md")
  }
  return base
}

const INSPECT_EDGE_STROKE: Record<InspectEdgeStatus, string | undefined> = {
  taken: "#10b981",
  waiting: "#0ea5e9",
  running: "#0ea5e9",
  faulted: "var(--destructive)",
  unreached: undefined,
}

const INSPECT_EDGE_WIDTH: Record<InspectEdgeStatus, number> = {
  taken: 2.3,
  waiting: 2.3,
  running: 2.6,
  faulted: 2.6,
  unreached: 1.5,
}

export const INSPECT_EDGE_PILL_CLASS: Record<InspectEdgeStatus, string> = {
  taken: "border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  waiting: "border-sky-500/55 bg-sky-500/15 text-sky-700 dark:text-sky-300",
  running: "border-sky-500/50 bg-sky-500/12 text-sky-700 dark:text-sky-300",
  faulted: "border-destructive/60 bg-destructive/12 text-destructive",
  unreached: "border-border/70 bg-card/85 text-muted-foreground/75 hover:text-foreground",
}

function resolveInspectEdgeDash(
  status: InspectEdgeStatus,
  isUnreached: boolean
): string | undefined {
  if (status === "waiting") return "6 4"
  return isUnreached ? "4 4" : undefined
}

function resolveLegacyStroke(
  data: ElsaCanvasEdge["data"],
  selected: boolean
): React.CSSProperties {
  if (data?.hasFaultedSubflow) return { strokeWidth: 2.2, stroke: "var(--destructive)" }
  if (data?.isActiveRunningPath) return { strokeWidth: 2.5, stroke: "#0ea5e9" }
  if (data?.isExecutedPath) return { strokeWidth: 2.2, stroke: "#10b981" }
  return {
    strokeWidth: selected ? 2.2 : 1.75,
    stroke: selected ? "var(--primary)" : undefined,
  }
}

export function resolveEdgeStrokeStyle(
  data: ElsaCanvasEdge["data"],
  selected: boolean
): React.CSSProperties {
  const inspect = data?.inspectMeta
  if (!inspect) return resolveLegacyStroke(data, selected)
  const hovered = Boolean(inspect.isHovered)
  const isUnreached = inspect.status === "unreached" && !selected && !hovered
  const baseWidth = INSPECT_EDGE_WIDTH[inspect.status]
  return {
    strokeWidth: selected || hovered ? baseWidth + 0.8 : baseWidth,
    stroke: selected ? "var(--primary)" : INSPECT_EDGE_STROKE[inspect.status],
    strokeDasharray: resolveInspectEdgeDash(inspect.status, isUnreached),
    opacity: isUnreached ? 0.35 : 1,
  }
}

export function resolveEdgeBadgeTone(options: {
  inspect?: EdgeInspectMeta
  selected: boolean
  isExecuted: boolean
  hasFault: boolean
}): string {
  const { inspect, selected, isExecuted, hasFault } = options
  if (selected) return "border-primary bg-primary/12 text-primary ring-2 ring-primary/35"
  if (inspect) {
    const hoverRing = inspect.isHovered ? " ring-2 ring-primary/45 scale-105" : ""
    return `${INSPECT_EDGE_PILL_CLASS[inspect.status]}${hoverRing}`
  }
  if (hasFault) return "border-destructive/60 bg-destructive/10 text-destructive"
  if (isExecuted) return "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
  return "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
}
