import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { Panel } from "@xyflow/react"
import {
  ArrowDownIcon,
  ArrowRightIcon,
  LayoutGridIcon,
  MapIcon,
  MaximizeIcon,
  Redo2Icon,
  Undo2Icon,
  WorkflowIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type { WorkflowLayoutDirection } from "@/lib/workflows/workflow-types"

export interface CanvasFloatingToolbarProps {
  readOnly: boolean
  hasNodes: boolean
  layoutDirection: WorkflowLayoutDirection
  canUndo: boolean
  canRedo: boolean
  showMiniMap: boolean
  onToggleMiniMap: () => void
  onFitView: () => void
  onAutoLayout?: (direction: WorkflowLayoutDirection) => void
  onChangeLayoutDirection?: (direction: WorkflowLayoutDirection) => void
  onUndo?: () => void
  onRedo?: () => void
}

const DIRECTION_OPTIONS = [
  { value: "LR", labelKey: "workflowsUi.canvas.toolbar.layoutHorizontal", Icon: ArrowRightIcon },
  { value: "TB", labelKey: "workflowsUi.canvas.toolbar.layoutVertical", Icon: ArrowDownIcon },
] as const

function LayoutDirectionToggle({
  value,
  onChange,
}: Readonly<{
  value: WorkflowLayoutDirection
  onChange: (direction: WorkflowLayoutDirection) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const isHorizontal = value === "LR"
  const current = DIRECTION_OPTIONS[isHorizontal ? 0 : 1]
  const next = DIRECTION_OPTIONS[isHorizontal ? 1 : 0]
  const CurrentIcon = current.Icon
  const currentLabel = workflowT(current.labelKey)
  const nextLabel = workflowT(next.labelKey)

  return (
    <div className="flex items-center rounded-lg border bg-card p-0.5 shadow-2xs">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-7 gap-1 px-2 text-xs"
        aria-label={workflowT("workflowsUi.canvas.toolbar.switchLayoutAria", {
          direction: nextLabel,
        })}
        aria-pressed={!isHorizontal}
        title={workflowT("workflowsUi.canvas.toolbar.switchLayoutTitle", {
          current: currentLabel,
          next: nextLabel,
        })}
        onClick={() => onChange(next.value)}
      >
        <CurrentIcon className="size-3.5" />
        <span className="hidden sm:inline">{currentLabel}</span>
      </Button>
    </div>
  )
}

export function CanvasFloatingToolbar({
  readOnly,
  hasNodes,
  layoutDirection,
  canUndo,
  canRedo,
  showMiniMap,
  onToggleMiniMap,
  onFitView,
  onAutoLayout,
  onChangeLayoutDirection,
  onUndo,
  onRedo,
}: Readonly<CanvasFloatingToolbarProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <Panel position="top-right" className="flex flex-wrap items-center justify-end gap-1.5">
      {!readOnly && onUndo && onRedo && (
        <div className="flex items-center rounded-lg border bg-card p-0.5 shadow-2xs">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canUndo}
            title={workflowT("workflows.text.undo", { defaultValue: "Undo" })}
            onClick={onUndo}
          >
            <Undo2Icon className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canRedo}
            title={workflowT("workflows.text.redo", { defaultValue: "Redo" })}
            onClick={onRedo}
          >
            <Redo2Icon className="size-3.5" />
          </Button>
        </div>
      )}

      {onChangeLayoutDirection && hasNodes && (
        <LayoutDirectionToggle value={layoutDirection} onChange={onChangeLayoutDirection} />
      )}

      {onAutoLayout && hasNodes && (
        <div className="flex items-center rounded-lg border bg-card p-0.5 shadow-2xs">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            title={workflowT("workflows.text.auto_arrange_nodes", {
              defaultValue: "Auto-arrange nodes",
            })}
            onClick={() => onAutoLayout(layoutDirection)}
          >
            <LayoutGridIcon className="size-3.5" />
            <span className="hidden sm:inline">
              {workflowT("workflows.text.auto_layout", { defaultValue: "Auto-Layout" })}
            </span>
          </Button>
        </div>
      )}

      <div className="flex items-center rounded-lg border bg-card p-0.5 shadow-2xs">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title={workflowT("workflows.text.fit_canvas_to_screen", {
            defaultValue: "Fit canvas to screen",
          })}
          onClick={onFitView}
        >
          <MaximizeIcon className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant={showMiniMap ? "secondary" : "ghost"}
          size="icon-sm"
          title={workflowT("workflows.text.toggle_minimap", { defaultValue: "Toggle MiniMap" })}
          onClick={onToggleMiniMap}
        >
          <MapIcon className="size-3.5" />
        </Button>
      </div>
    </Panel>
  )
}

export function CanvasEmptyOverlay({
  title,
  description,
}: Readonly<{
  title: string
  description: string
}>) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
      <div className="flex max-w-sm flex-col items-center rounded-2xl border border-dashed bg-card/85 px-6 py-8 text-center shadow-xs backdrop-blur-xs">
        <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <WorkflowIcon className="size-5" />
        </div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
