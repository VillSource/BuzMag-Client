import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { Handle, type NodeProps, Position } from "@xyflow/react"
import { cn } from "cn"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  LayersIcon,
  PlayIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InspectStatusPill } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import {
  ActivityStatusBadge,
  CategoryIcon,
} from "@/components/workflows/shared/workflow-status-badges"
import {
  resolveInspectAccentClass,
  resolveInspectCardClass,
} from "@/lib/workflows/elsa-inspect-styles"
import { detectSubflowSlots } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaCanvasNode, ElsaSequenceStepMeta } from "@/lib/workflows/workflow-types"

function SequenceStepActions({
  id,
  meta,
  readOnly,
}: Readonly<{
  id: string
  meta?: ElsaSequenceStepMeta
  readOnly: boolean
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (readOnly || !meta) return null
  const isFirst = meta.stepIndex <= 0
  const isLast = meta.stepIndex >= meta.totalSteps - 1

  return (
    <div className="nodrag flex shrink-0 items-center gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title={workflowT("workflows.text.insert_step_after", { defaultValue: "Insert step after" })}
        onClick={(e) => {
          e.stopPropagation()
          meta.onInsertAfter?.(id)
        }}
      >
        <PlusIcon className="size-3 text-primary" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title={workflowT("workflows.text.move_step_up", { defaultValue: "Move step up" })}
        disabled={isFirst}
        onClick={(e) => {
          e.stopPropagation()
          meta.onMoveStep?.(id, "up")
        }}
      >
        <ArrowUpIcon className="size-3" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title={workflowT("workflows.text.move_step_down", { defaultValue: "Move step down" })}
        disabled={isLast}
        onClick={(e) => {
          e.stopPropagation()
          meta.onMoveStep?.(id, "down")
        }}
      >
        <ArrowDownIcon className="size-3" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title={workflowT("workflows.text.clone_step", { defaultValue: "Clone step" })}
        onClick={(e) => {
          e.stopPropagation()
          meta.onCloneNode?.(id)
        }}
      >
        <CopyIcon className="size-3" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        title={workflowT("workflows.text.delete_step", { defaultValue: "Delete step" })}
        onClick={(e) => {
          e.stopPropagation()
          meta.onDeleteNode?.(id)
        }}
      >
        <Trash2Icon className="size-3 text-destructive" />
      </Button>
    </div>
  )
}

function resolveSequenceCardClass(
  inspectMeta: ElsaCanvasNode["data"]["inspectMeta"],
  highlighted: boolean
): string {
  if (inspectMeta) return resolveInspectCardClass({ meta: inspectMeta, highlighted })
  return highlighted
    ? "border-primary ring-2 ring-primary/30 shadow-md"
    : "border-border hover:border-primary/45"
}

function SequenceStepBadges({
  subflowCount,
  inspectMeta,
  execution,
}: Readonly<{
  subflowCount: number
  inspectMeta: ElsaCanvasNode["data"]["inspectMeta"]
  execution: ElsaCanvasNode["data"]["execution"]
}>) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      {subflowCount > 0 && (
        <Badge variant="outline" className="gap-0.5 px-1 text-[10px]">
          <LayersIcon className="size-2.5 text-primary" />
          {subflowCount}
        </Badge>
      )}
      {inspectMeta ? (
        <InspectStatusPill status={inspectMeta.status} compact />
      ) : (
        execution && <ActivityStatusBadge status={execution.status} />
      )}
    </div>
  )
}

export const ElsaSequenceStepNode = React.memo(function ElsaSequenceStepNode({
  id,
  data,
  selected,
  targetPosition = Position.Top,
  sourcePosition = Position.Bottom,
}: NodeProps<ElsaCanvasNode>) {
  const { t: workflowT } = useWorkflowTranslation()
  const meta = data.sequenceMeta
  const stepNumber = (meta?.stepIndex ?? 0) + 1
  const subflowCount = detectSubflowSlots(data.activity, data.descriptor).length
  const inspectMeta = data.inspectMeta
  const cardClass = resolveSequenceCardClass(
    inspectMeta,
    Boolean(selected || data.isHighlightedStep)
  )

  return (
    <div
      className={cn(
        "group relative w-[296px] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs transition-all",
        cardClass
      )}
    >
      {inspectMeta && (
        <div className={cn("h-1 w-full", resolveInspectAccentClass(inspectMeta.status))} />
      )}
      <Handle
        key={`In-${targetPosition}`}
        id="In"
        type="target"
        position={targetPosition}
        className="!size-2.5 !border-2 !border-card !bg-muted-foreground"
      />

      <div className="flex items-center justify-between gap-2 border-b bg-muted/25 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Badge variant="secondary" className="font-mono text-[10px]">
            #{stepNumber}
          </Badge>
          <CategoryIcon
            iconKey={data.categoryVisual.iconKey}
            className={cn("size-3.5 shrink-0", data.categoryVisual.iconTextClass)}
          />
          {stepNumber === 1 && (
            <Badge
              variant="outline"
              className="gap-0.5 border-emerald-500/40 bg-emerald-500/10 px-1.5 text-[10px] text-emerald-700 dark:text-emerald-300"
            >
              <PlayIcon className="size-2.5" />
              {workflowT("workflows.text.first")}
            </Badge>
          )}
        </div>
        <SequenceStepActions id={id} meta={meta} readOnly={data.readOnly} />
      </div>

      <div className="flex flex-col gap-1 px-3 py-2.5">
        <div className="truncate text-xs font-semibold">{data.label}</div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-mono text-[10px] text-muted-foreground">
            {data.subtitle}
          </span>
          <SequenceStepBadges
            subflowCount={subflowCount}
            inspectMeta={inspectMeta}
            execution={data.execution}
          />
        </div>
      </div>

      <Handle
        key={`Done-${sourcePosition}`}
        id="Done"
        type="source"
        position={sourcePosition}
        className="!size-2.5 !border-2 !border-card !bg-primary"
      />
    </div>
  )
})
