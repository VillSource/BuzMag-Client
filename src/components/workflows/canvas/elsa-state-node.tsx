import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { Handle, type NodeProps, Position } from "@xyflow/react"
import { cn } from "cn"
import { CopyIcon, LogInIcon, LogOutIcon, PlayIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InspectStateCardBody } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { resolveInspectCardClass } from "@/lib/workflows/elsa-inspect-styles"
import { extractStateMeta } from "@/lib/workflows/elsa-multi-kind"
import type {
  ElsaCanvasNode,
  ElsaStateNodeMeta,
  NodeInspectMeta,
} from "@/lib/workflows/workflow-types"

function StateHeaderActions({
  id,
  meta,
  readOnly,
}: Readonly<{
  id: string
  meta?: ElsaStateNodeMeta
  readOnly: boolean
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (readOnly || !meta) return null

  return (
    <div className="nodrag flex shrink-0 items-center gap-0.5">
      <Button
        type="button"
        variant={meta.isInitial ? "secondary" : "ghost"}
        size="icon-xs"
        title={workflowT("workflows.text.set_as_initial_state", {
          defaultValue: "Set as initial state",
        })}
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
        title={workflowT("workflows.text.add_outbound_transition", {
          defaultValue: "Add outbound transition",
        })}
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
        title={workflowT("workflows.text.clone_state", { defaultValue: "Clone state" })}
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
        title={workflowT("workflows.text.delete_state", { defaultValue: "Delete state" })}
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

function resolveStudioAccent(isInitial: boolean, isTerminal: boolean): string {
  if (isTerminal && !isInitial) return "bg-amber-500"
  if (isInitial) return "bg-emerald-500"
  return "bg-primary/60"
}

function StateRoleBadges({
  isInitial,
  isTerminal,
}: Readonly<{
  isInitial: boolean
  isTerminal: boolean
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {isInitial && (
        <Badge
          variant="outline"
          className="border-emerald-500/40 bg-emerald-500/10 px-1.5 text-[10px] text-emerald-700 dark:text-emerald-300"
        >
          {workflowT("workflows.text.initial", { defaultValue: "Initial" })}
        </Badge>
      )}
      {isTerminal && (
        <Badge
          variant="outline"
          className="border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-700 dark:text-amber-300"
        >
          {workflowT("workflows.text.terminal", { defaultValue: "Terminal" })}
        </Badge>
      )}
      {!isInitial && !isTerminal && (
        <Badge variant="secondary" className="px-1.5 text-[10px]">
          {workflowT("workflows.text.state", { defaultValue: "State" })}
        </Badge>
      )}
    </div>
  )
}

function resolveStateCardClass(
  inspectMeta: NodeInspectMeta | undefined,
  highlighted: boolean
): string {
  if (inspectMeta) return resolveInspectCardClass({ meta: inspectMeta, highlighted })
  return highlighted
    ? "border-primary ring-2 ring-primary/30 shadow-md"
    : "border-border hover:border-primary/45"
}

function StudioStateCardBody({
  id,
  label,
  isInitial,
  isTerminal,
  entryName,
  exitName,
  stateMeta,
  readOnly,
}: Readonly<{
  id: string
  label: string
  isInitial: boolean
  isTerminal: boolean
  entryName: string | null
  exitName: string | null
  stateMeta?: ElsaStateNodeMeta
  readOnly: boolean
}>) {
  const { t: _resumeT } = useResumeTranslation()
  return (
    <>
      <div className={cn("h-1 w-full", resolveStudioAccent(isInitial, isTerminal))} />
      <div className="flex items-center justify-between gap-2 border-b bg-muted/20 px-3 py-2">
        <StateRoleBadges isInitial={isInitial} isTerminal={isTerminal} />
        <StateHeaderActions id={id} meta={stateMeta} readOnly={readOnly} />
      </div>
      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        <div className="truncate text-sm font-semibold">{label}</div>
        <div className="flex flex-col gap-1 text-[11px] text-muted-foreground">
          <div className="flex min-w-0 items-center gap-1.5">
            <LogInIcon className="size-3 shrink-0" />
            <span className="min-w-0 truncate">
              {_resumeT("workflows.text.resume_765752189c", { defaultValue: "Entry:" })}{" "}
              {entryName ?? _resumeT("workflowsUi.canvas.state.none")}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <LogOutIcon className="size-3 shrink-0" />
            <span className="min-w-0 truncate">
              {_resumeT("workflows.text.resume_09b80c6bff", { defaultValue: "Exit:" })}{" "}
              {exitName ?? _resumeT("workflowsUi.canvas.state.none")}
            </span>
          </div>
        </div>
      </div>
    </>
  )
}

export const ElsaStateNode = React.memo(function ElsaStateNode({
  id,
  data,
  selected,
  targetPosition = Position.Left,
  sourcePosition = Position.Right,
}: NodeProps<ElsaCanvasNode>) {
  const stateMeta = data.stateMeta
  const extracted = extractStateMeta(data.activity)
  const isInitial = stateMeta?.isInitial ?? extracted.isInitial
  const isTerminal = stateMeta ? stateMeta.outboundCount === 0 : extracted.isFinal
  const highlighted = Boolean(selected || data.isHighlightedStep)

  return (
    <div
      className={cn(
        "group relative w-[276px] overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs transition-all",
        resolveStateCardClass(data.inspectMeta, highlighted)
      )}
    >
      <Handle
        key={`In-${targetPosition}`}
        id="In"
        type="target"
        position={targetPosition}
        className="!size-3 !border-2 !border-card !bg-muted-foreground"
      />

      {data.inspectMeta ? (
        <InspectStateCardBody
          label={data.label}
          isInitial={isInitial}
          isTerminal={isTerminal}
          entryName={extracted.entryName}
          exitName={extracted.exitName}
          inspectMeta={data.inspectMeta}
        />
      ) : (
        <StudioStateCardBody
          id={id}
          label={data.label}
          isInitial={isInitial}
          isTerminal={isTerminal}
          entryName={extracted.entryName}
          exitName={extracted.exitName}
          stateMeta={stateMeta}
          readOnly={data.readOnly}
        />
      )}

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
