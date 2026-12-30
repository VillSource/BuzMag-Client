import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { LayoutGridIcon, PlayIcon, PlusIcon, RocketIcon, SlidersHorizontalIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

import type { ElsaWorkflowKind } from "@/lib/workflows/workflow-types"

export interface StudioMobileBottomBarProps {
  activeKind?: ElsaWorkflowKind
  canEdit: boolean
  selectedNodeLabel?: string | null
  isSaving?: boolean
  onOpenToolbox: () => void
  onAddState?: () => void
  onOpenInspector: () => void
  onAutoLayout: () => void
  onOpenTestRun: () => void
  onPublish: () => void
}

function resolveAddLabel(activeKind: ElsaWorkflowKind): string {
  if (activeKind === "statemachine") return "State"
  if (activeKind === "sequence") return "Step"
  return "Activity"
}

export function StudioMobileBottomBar({
  activeKind = "flowchart",
  canEdit,
  selectedNodeLabel,
  isSaving,
  onOpenToolbox,
  onAddState,
  onOpenInspector,
  onAutoLayout,
  onOpenTestRun,
  onPublish,
}: Readonly<StudioMobileBottomBarProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const addLabel = resolveAddLabel(activeKind)

  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border bg-card/95 p-1.5 shadow-lg backdrop-blur-md">
        {canEdit && (
          <Button
            type="button"
            variant="default"
            size="sm"
            className="rounded-xl text-xs"
            onClick={activeKind === "statemachine" && onAddState ? onAddState : onOpenToolbox}
          >
            <PlusIcon className="size-3.5" />
            {addLabel}
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="max-w-[130px] rounded-xl text-xs"
          onClick={onOpenInspector}
        >
          <SlidersHorizontalIcon className="size-3.5 shrink-0" />
          <span className="truncate">
            {selectedNodeLabel || workflowT("workflows.text.settings")}
          </span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title={workflowT("workflows.text.auto_layout", { defaultValue: "Auto-Layout" })}
          onClick={onAutoLayout}
        >
          <LayoutGridIcon className="size-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title={workflowT("workflows.text.run", { defaultValue: "Run" })}
          onClick={onOpenTestRun}
        >
          <PlayIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
        </Button>

        {canEdit && (
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            disabled={isSaving}
            title={workflowT("workflows.text.publish", { defaultValue: "Publish" })}
            onClick={onPublish}
          >
            <RocketIcon className="size-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
