import * as React from "react"
import { Handle, type NodeProps, Position } from "@xyflow/react"
import { cn } from "cn"
import {
  CopyIcon,
  FlagIcon,
  LogInIcon,
  LogOutIcon,
  PlayIcon,
  Trash2Icon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
        variant={meta.isFinal ? "secondary" : "ghost"}
        size="icon-xs"
        title="Toggle final state"
        onClick={(e) => {
          e.stopPropagation()
          meta.onToggleFinal?.(id)
        }}
      >
        <FlagIcon className="size-3 text-amber-600 dark:text-amber-400" />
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

function resolveStateAccent(isInitial: boolean, isFinal: boolean): string {
  if (isFinal) return "bg-amber-500"
  if (isInitial) return "bg-emerald-500"
  return "bg-primary/60"
}

function StateRoleBadges({
  isInitial,
  isFinal,
}: {
  isInitial: boolean
  isFinal: boolean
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
      {isFinal && (
        <Badge
          variant="outline"
          className="border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-700 dark:text-amber-300"
        >
          Final
        </Badge>
      )}
      {!isInitial && !isFinal && (
        <Badge variant="secondary" className="px-1.5 text-[10px]">
          State
        </Badge>
      )}
    </div>
  )
}

export const ElsaStateNode = React.memo(function ElsaStateNode({
  id,
  data,
  selected,
  targetPosition = Position.Left,
  sourcePosition = Position.Right,
}: NodeProps<ElsaCanvasNode>) {
  const stateMeta = data.stateMeta as ElsaStateNodeMeta | undefined
  const extracted = extractStateMeta(data.activity)
  const isInitial = stateMeta?.isInitial ?? extracted.isInitial
  const isFinal = stateMeta?.isFinal ?? extracted.isFinal

  return (
    <div
      className={cn(
        "group relative w-[276px] overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs transition-all",
        selected
          ? "border-primary ring-2 ring-primary/30 shadow-md"
          : "border-border hover:border-primary/45"
      )}
    >
      <Handle
        key={`In-${targetPosition}`}
        id="In"
        type="target"
        position={targetPosition}
        className="!size-3 !border-2 !border-card !bg-muted-foreground"
      />

      <div className={cn("h-1 w-full", resolveStateAccent(isInitial, isFinal))} />

      <div className="flex items-center justify-between gap-2 border-b bg-muted/20 px-3 py-2">
        <StateRoleBadges isInitial={isInitial} isFinal={isFinal} />
        <StateHeaderActions id={id} meta={stateMeta} readOnly={data.readOnly} />
      </div>

      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        <div className="truncate text-sm font-semibold">{data.label}</div>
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
