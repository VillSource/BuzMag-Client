import {
  LayoutGridIcon,
  PlayIcon,
  PlusIcon,
  RocketIcon,
  SlidersHorizontalIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"

export interface StudioMobileBottomBarProps {
  canEdit: boolean
  selectedNodeLabel?: string | null
  isSaving?: boolean
  onOpenToolbox: () => void
  onOpenInspector: () => void
  onAutoLayout: () => void
  onOpenTestRun: () => void
  onPublish: () => void
}

export function StudioMobileBottomBar({
  canEdit,
  selectedNodeLabel,
  isSaving,
  onOpenToolbox,
  onOpenInspector,
  onAutoLayout,
  onOpenTestRun,
  onPublish,
}: StudioMobileBottomBarProps) {
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border bg-card/95 p-1.5 shadow-lg backdrop-blur-md">
        {canEdit && (
          <Button
            type="button"
            variant="default"
            size="sm"
            className="rounded-xl text-xs"
            onClick={onOpenToolbox}
          >
            <PlusIcon className="size-3.5" />
            Activity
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
            {selectedNodeLabel || "Settings"}
          </span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Auto-Layout"
          onClick={onAutoLayout}
        >
          <LayoutGridIcon className="size-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Run"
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
            title="Publish"
            onClick={onPublish}
          >
            <RocketIcon className="size-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
