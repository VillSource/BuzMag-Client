import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ArrowRightIcon, LayersIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { detectSubflowSlots, type SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

export interface StudioNodeSubflowsCardProps {
  node: ElsaCanvasNode
  descriptor?: ActivityDescriptor
  onOpenSubflow: (segment: SubflowPathSegment) => void
}

export function StudioNodeSubflowsCard({
  node,
  descriptor,
  onOpenSubflow,
}: Readonly<StudioNodeSubflowsCardProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const slots = detectSubflowSlots(node.data.activity, descriptor)
  if (slots.length === 0) return null

  return (
    <div className="flex flex-col gap-2 border-b bg-muted/15 px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-xs font-semibold">
        <LayersIcon className="size-3.5 shrink-0 text-primary" />
        <span className="truncate">
          {workflowT("workflows.text.sub_workflows", { defaultValue: "Sub-Workflows" })}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {slots.map((slot) => (
          <div
            key={slot.slotKey}
            className="flex items-center justify-between gap-2 rounded-lg border bg-card px-2.5 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="min-w-0 max-h-16 overflow-y-auto text-xs font-medium wrap-anywhere">
                {slot.displayName}
              </span>
              <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
                {workflowT("workflowsUi.studio.slot.stepCount", { count: slot.childCount })}
              </Badge>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 shrink-0 text-xs"
              onClick={() =>
                onOpenSubflow({
                  nodeId: node.id,
                  slotKey: slot.slotKey,
                  label: slot.isSelfContainer
                    ? node.data.label
                    : `${node.data.label} · ${slot.displayName}`,
                })
              }
            >
              {workflowT("workflows.text.open", { defaultValue: "Open" })}
              <ArrowRightIcon className="size-3" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
