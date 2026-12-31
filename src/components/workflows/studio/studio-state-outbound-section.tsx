import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function OutboundTransitionRow({
  nodeId,
  edge,
  idx,
  total,
  readOnly,
  onSelectTransition,
  onReorderTransition,
}: Readonly<{
  nodeId: string
  edge: ElsaCanvasEdge
  idx: number
  total: number
  readOnly?: boolean
  onSelectTransition: (edgeId: string) => void
  onReorderTransition: (fromId: string, edgeId: string, dir: "up" | "down") => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card px-2 py-1.5 text-xs">
      <button
        type="button"
        onClick={() => onSelectTransition(edge.id)}
        className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-primary"
      >
        <span className="min-w-0 font-semibold wrap-anywhere">
          {edge.data?.portLabel || _resumeT("workflowsUi.studio.transition.defaultName")}
        </span>
        <ArrowRightIcon className="size-3 shrink-0 text-muted-foreground" />
        <span className="min-w-0 text-muted-foreground wrap-anywhere">{edge.target}</span>
      </button>
      {!readOnly && (
        <div className="flex shrink-0 items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={idx === 0}
            title={_resumeT("workflows.text.resume_2c30716d4a", {
              defaultValue: "Evaluate earlier",
            })}
            onClick={() => onReorderTransition(nodeId, edge.id, "up")}
          >
            <ArrowUpIcon className="size-3" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={idx === total - 1}
            title={_resumeT("workflows.text.resume_7ce0c44489", { defaultValue: "Evaluate later" })}
            onClick={() => onReorderTransition(nodeId, edge.id, "down")}
          >
            <ArrowDownIcon className="size-3" />
          </Button>
        </div>
      )}
    </div>
  )
}

export function StateOutboundSection({
  nodeId,
  allStates,
  outboundEdges,
  readOnly,
  onAddTransition,
  onSelectTransition,
  onReorderTransition,
}: Readonly<{
  nodeId: string
  allStates: ElsaCanvasNode[]
  outboundEdges: ElsaCanvasEdge[]
  readOnly?: boolean
  onAddTransition: (fromId: string, toId: string) => void
  onSelectTransition: (edgeId: string) => void
  onReorderTransition: (fromId: string, edgeId: string, dir: "up" | "down") => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const defaultTarget = allStates.find((s) => s.id !== nodeId)?.id ?? allStates[0]?.id ?? null
  const [targetId, setTargetId] = React.useState<string | null>(defaultTarget)
  const resolvedTarget =
    targetId && allStates.some((s) => s.id === targetId) ? targetId : defaultTarget

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-muted/15 p-3">
      <span className="text-xs font-semibold">
        {_resumeT("workflows.text.resume_8389c62b63", { defaultValue: "Outbound Transitions (" })}
        {outboundEdges.length})
      </span>
      {outboundEdges.length === 0 ? (
        <p className="text-[11px] text-amber-700 dark:text-amber-300">
          {_resumeT("workflows.text.resume_d9bb2f6524", {
            defaultValue:
              "Terminal state — no outbound transitions. The state machine completes after Entry finishes.",
          })}
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {outboundEdges.map((edge, idx) => (
            <OutboundTransitionRow
              key={edge.id}
              nodeId={nodeId}
              edge={edge}
              idx={idx}
              total={outboundEdges.length}
              readOnly={readOnly}
              onSelectTransition={onSelectTransition}
              onReorderTransition={onReorderTransition}
            />
          ))}
        </div>
      )}
      {!readOnly && allStates.length > 0 && (
        <div className="flex items-center gap-1.5 pt-1">
          <Select value={resolvedTarget} onValueChange={setTargetId}>
            <SelectTrigger className="h-8 flex-1 text-xs">
              <SelectValue
                placeholder={_resumeT("workflows.text.resume_e757aab0aa", {
                  defaultValue: "Target state...",
                })}
              />
            </SelectTrigger>
            <SelectContent className="studio-inspector-options">
              {allStates.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 text-xs"
            disabled={!resolvedTarget}
            onClick={() => resolvedTarget && onAddTransition(nodeId, resolvedTarget)}
          >
            <PlusIcon className="size-3.5" />
            {_resumeT("workflows.text.resume_61cc55aa04", { defaultValue: "Add" })}
          </Button>
        </div>
      )}
    </div>
  )
}
