import * as React from "react"
import { Handle, type NodeProps, Position } from "@xyflow/react"
import { cn } from "cn"
import {
  CopyIcon,
  LogInIcon,
  LogOutIcon,
  PlayIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ActivityStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { extractStateMeta } from "@/lib/workflows/elsa-multi-kind"
import type {
  ElsaCanvasNode,
  ElsaStateNodeMeta,
} from "@/lib/workflows/workflow-types"

function StateHeaderActions({
  id,
  meta,
  readOnly,
}: {
  id: string
  meta?: ElsaStateNodeMeta
  readOnly: boolean
}) {
  if (readOnly || !meta) return null

  return (
    <div className="nodrag flex shrink-0 items-center gap-0.5">
      <Button
        type="button"
        variant={meta.isInitial ? "secondary" : "ghost"}
        size="icon-xs"
        title="Set as initial state"
        onClick={(e) => {
          e.stopPropagation()
          meta.onSetInitial?.(id)
        }}
      >
        <PlayIcon className="size-3 text-emerald-600 dark:text-emerald-400" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Add outbound transition"
        onClick={(e) => {
          e.stopPropagation()
          meta.onAddTransitionFrom?.(id)
        }}
      >
        <PlusIcon className="size-3 text-primary" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Clone state"
        onClick={(e) => {
          e.stopPropagation()
          meta.onCloneState?.(id)
        }}
      >
        <CopyIcon className="size-3" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title="Delete state"
        onClick={(e) => {
          e.stopPropagation()
          meta.onDeleteState?.(id)
        }}
      >
        <Trash2Icon className="size-3 text-destructive" />
      </Button>
    </div>
  )
}

function resolveStateAccent(
  isInitial: boolean,
  isTerminal: boolean,
  execStatus?: string
): string {
  if (execStatus === "Running") return "bg-sky-500"
  if (execStatus === "Faulted") return "bg-destructive"
  if (execStatus === "Completed") return "bg-emerald-500"
  if (isTerminal && !isInitial) return "bg-amber-500"
  if (isInitial) return "bg-emerald-500"
  return "bg-primary/60"
}

function resolveStateCardClass(options: {
  highlighted: boolean
  execStatus?: string
  isDimmed?: boolean
}): string {
  const { highlighted, execStatus, isDimmed } = options
  if (highlighted) return "border-primary ring-2 ring-primary/30 shadow-md"
  if (execStatus === "Running") return "border-sky-500 ring-2 ring-sky-500/35 shadow-md"
  if (execStatus === "Faulted") return "border-destructive ring-2 ring-destructive/30 shadow-md"
  if (execStatus === "Completed") return "border-emerald-500/50 bg-emerald-500/[0.03]"
  if (isDimmed) return "border-border opacity-60 hover:opacity-100"
  return "border-border hover:border-primary/45"
}

function StateExecBadges({
  execStatus,
  visitCount,
}: {
  execStatus?: string
  visitCount: number
}) {
  return (
    <>
      {execStatus === "Running" && (
        <Badge
          variant="outline"
          className="gap-1 border-sky-500/40 bg-sky-500/10 px-1.5 text-[10px] text-sky-700 dark:text-sky-300"
        >
          <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />
          Current
        </Badge>
      )}
      {visitCount > 1 && (
        <span className="rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">
          ×{visitCount}
        </span>
      )}
    </>
  )
}

function StateRoleBadges({
  isInitial,
  isTerminal,
}: {
  isInitial: boolean
  isTerminal: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {isInitial && (
        <Badge
          variant="outline"
          className="border-emerald-500/40 bg-emerald-500/10 px-1.5 text-[10px] text-emerald-700 dark:text-emerald-300"
        >
          Initial
        </Badge>
      )}
      {isTerminal && (
        <Badge
          variant="outline"
          className="border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-700 dark:text-amber-300"
        >
          Terminal
        </Badge>
      )}
      {!isInitial && !isTerminal && (
        <Badge variant="secondary" className="px-1.5 text-[10px]">
          State
        </Badge>
      )}
    </div>
  )
}

function resolveStateDisplayFlags(
  data: ElsaCanvasNode["data"],
  selected?: boolean
) {
  const stateMeta = data.stateMeta
  const extracted = extractStateMeta(data.activity)
  return {
    extracted,
    isInitial: stateMeta?.isInitial ?? extracted.isInitial,
    isTerminal: stateMeta ? stateMeta.outboundCount === 0 : extracted.isFinal,
    highlighted: Boolean(selected || data.isHighlightedStep),
  }
}

export const ElsaStateNode = React.memo(function ElsaStateNode({
  id,
  data,
  selected,
  targetPosition = Position.Left,
  sourcePosition = Position.Right,
}: NodeProps<ElsaCanvasNode>) {
  const stateMeta = data.stateMeta
  const { extracted, isInitial, isTerminal, highlighted } =
    resolveStateDisplayFlags(data, selected)
  const execStatus = data.execution?.status
  const visitCount = data.execution?.executionCount ?? 0

  return (
    <div
      className={cn(
        "group relative w-[276px] overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs transition-all",
        resolveStateCardClass({
          highlighted,
          execStatus,
          isDimmed: stateMeta?.isDimmed,
        })
      )}
    >
      <Handle
        key={`In-${targetPosition}`}
        id="In"
        type="target"
        position={targetPosition}
        className="!size-3 !border-2 !border-card !bg-muted-foreground"
      />

      <div className={cn("h-1 w-full", resolveStateAccent(isInitial, isTerminal, execStatus))} />

      <div className="flex items-center justify-between gap-2 border-b bg-muted/20 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <StateRoleBadges isInitial={isInitial} isTerminal={isTerminal} />
          <StateExecBadges execStatus={execStatus} visitCount={visitCount} />
        </div>
        <StateHeaderActions id={id} meta={stateMeta} readOnly={data.readOnly} />
      </div>

      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 truncate text-sm font-semibold">{data.label}</div>
          {data.execution && (
            <ActivityStatusBadge status={data.execution.status} />
          )}
        </div>
        <div className="flex flex-col gap-1 text-[11px] text-muted-foreground">
          <div className="flex min-w-0 items-center gap-1.5">
            <LogInIcon className="size-3 shrink-0" />
            <span className="min-w-0 truncate">
              Entry: {extracted.entryName ?? "None"}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <LogOutIcon className="size-3 shrink-0" />
            <span className="min-w-0 truncate">
              Exit: {extracted.exitName ?? "None"}
            </span>
          </div>
        </div>
      </div>

      <Handle
        key={`Done-${sourcePosition}`}
        id="Done"
        type="source"
        position={sourcePosition}
        className="!size-3 !border-2 !border-card !bg-primary"
      />
    </div>
  )
})
