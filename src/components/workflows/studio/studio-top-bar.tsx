import {
  ArrowLeftIcon,
  Code2Icon,
  DownloadIcon,
  HistoryIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PlayIcon,
  RocketIcon,
  UndoDotIcon,
} from "lucide-react"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { DefinitionPublishBadge } from "@/components/workflows/shared/workflow-status-badges"
import { StudioAutoSaveBadge } from "@/components/workflows/studio/studio-auto-save-badge"
import type { StudioAutoSaveStatus } from "@/hooks/use-workflow-auto-save"
import {
  detectWorkflowKind,
  workflowKindLabel,
} from "@/lib/workflows/elsa-multi-kind"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

export interface StudioTopBarProps {
  model: LinkedWorkflowDefinitionModel
  isMobile: boolean
  saveStatus: StudioAutoSaveStatus
  lastSavedAt: Date | null
  isPublishing?: boolean
  isEditableFlowchart: boolean
  showToolbox?: boolean
  showInspector?: boolean
  onBack: () => void
  onChangeName: (name: string) => void
  onPublish: () => void
  onRetrySave: () => void
  onRetract: () => void
  onOpenTestRun: () => void
  onExportJson: () => void
  onToggleToolbox?: () => void
  onToggleInspector?: () => void
  onOpenInspectorTab: (tab: StudioInspectorTab) => void
}

function StudioOverflowMenu({
  canRetract,
  onOpenInspectorTab,
  onExportJson,
  onRetract,
}: Readonly<{
  canRetract: boolean
  onOpenInspectorTab: (tab: StudioInspectorTab) => void
  onExportJson: () => void
  onRetract: () => void
}>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="More studio actions"
          />
        }
      >
        <MoreHorizontalIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => onOpenInspectorTab("json")}>
          <Code2Icon className="size-4" />
          JSON Definition
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenInspectorTab("versions")}>
          <HistoryIcon className="size-4" />
          Version History
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onExportJson}>
          <DownloadIcon className="size-4" />
          Export .workflow.json
        </DropdownMenuItem>
        {canRetract && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onRetract}>
              <UndoDotIcon className="size-4" />
              Unpublish (Retract)
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function StudioTitleCluster(props: Readonly<{
  model: LinkedWorkflowDefinitionModel
  canEdit: boolean
  isMobile: boolean
  saveStatus: StudioAutoSaveStatus
  lastSavedAt: Date | null
  showToolbox?: boolean
  onBack: () => void
  onToggleToolbox?: () => void
  onChangeName: (name: string) => void
  onRetrySave: () => void
}>) {
  const { model, canEdit, isMobile, showToolbox, onBack, onToggleToolbox } = props
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        title="Back to Definitions"
        onClick={onBack}
      >
        <ArrowLeftIcon className="size-4" />
      </Button>

      {!isMobile && onToggleToolbox && (
        <Button
          type="button"
          variant={showToolbox ? "secondary" : "ghost"}
          size="icon-sm"
          title="Toggle Activity Toolbox"
          onClick={onToggleToolbox}
        >
          <PanelLeftIcon className="size-4" />
        </Button>
      )}

      <Input
        value={model.name ?? ""}
        disabled={!canEdit}
        aria-label="Workflow name"
        placeholder="Untitled Workflow"
        onChange={(e) => props.onChangeName(e.target.value)}
        className="h-8 max-w-[180px] border-transparent bg-transparent px-2 text-sm font-semibold hover:border-border focus-visible:border-ring md:max-w-xs"
      />

      <Badge variant="secondary" className="shrink-0 font-mono text-[11px]">
        v{model.version ?? 1}
      </Badge>
      <Badge variant="outline" className="hidden shrink-0 text-[10px] sm:inline-flex">
        {workflowKindLabel(
          detectWorkflowKind((model.root as { type?: string } | null)?.type)
        )}
      </Badge>
      <div className="hidden sm:block">
        <DefinitionPublishBadge
          isPublished={model.isPublished}
          isReadonly={model.isReadonly}
        />
      </div>
      <StudioAutoSaveBadge
        status={props.saveStatus}
        lastSavedAt={props.lastSavedAt}
        onRetry={props.onRetrySave}
      />
    </div>
  )
}

export function StudioTopBar(props: Readonly<StudioTopBarProps>) {
  const canEdit = Boolean(props.isEditableFlowchart && !props.model.isReadonly)
  const canRetract = Boolean(props.model.isPublished && !props.model.isReadonly)

  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b bg-background px-3 py-2 md:px-4">
      <StudioTitleCluster
        model={props.model}
        canEdit={canEdit}
        isMobile={props.isMobile}
        saveStatus={props.saveStatus}
        lastSavedAt={props.lastSavedAt}
        showToolbox={props.showToolbox}
        onBack={props.onBack}
        onToggleToolbox={props.onToggleToolbox}
        onChangeName={props.onChangeName}
        onRetrySave={props.onRetrySave}
      />

      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={props.onOpenTestRun}
        >
          <PlayIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="hidden sm:inline">Run</span>
        </Button>

        {canEdit && (
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={Boolean(props.isPublishing)}
            onClick={props.onPublish}
          >
            {props.isPublishing ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <RocketIcon className="size-3.5" />
            )}
            <span className="hidden sm:inline">
              {props.isPublishing ? "Publishing..." : "Publish"}
            </span>
          </Button>
        )}

        <StudioOverflowMenu
          canRetract={canRetract}
          onOpenInspectorTab={props.onOpenInspectorTab}
          onExportJson={props.onExportJson}
          onRetract={props.onRetract}
        />

        {!props.isMobile && props.onToggleInspector && (
          <Button
            type="button"
            variant={props.showInspector ? "secondary" : "ghost"}
            size="icon-sm"
            title="Toggle Inspector Panel"
            onClick={props.onToggleInspector}
          >
            <PanelRightIcon className="size-4" />
          </Button>
        )}
      </div>
    </header>
  )
}
