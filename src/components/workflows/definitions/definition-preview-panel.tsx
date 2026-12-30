import type { TFunction } from "i18next"
import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { Trash2Icon } from "lucide-react"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DefinitionPreviewActions,
  DefinitionPreviewLabelsAndVersions,
} from "@/components/workflows/definitions/definition-preview-sections"
import { WorkflowResponsivePanel } from "@/components/workflows/shared/workflow-responsive-panel"
import { DefinitionPublishBadge } from "@/components/workflows/shared/workflow-status-badges"
import {
  useWorkflowDefinitionDetail,
  useWorkflowDefinitionVersions,
} from "@/hooks/use-workflow-definitions"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"
import { detectWorkflowKind, workflowKindLabel } from "@/lib/workflows/elsa-multi-kind"

export interface DefinitionPreviewPanelProps {
  summary: LinkedWorkflowDefinitionSummary | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenStudio: (definitionId: string) => void
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
  onPublish: (definitionId: string) => void
  onRetract: (definitionId: string) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
  onDelete: (item: LinkedWorkflowDefinitionSummary) => void
}

function countArrayProp(obj: Record<string, unknown> | undefined, key: string): number {
  const val = obj?.[key]
  return Array.isArray(val) ? val.length : 0
}

function resolveDefinitionCounts(
  detail: LinkedWorkflowDefinitionModel | null | undefined,
  t: TFunction
) {
  const rootObj = detail?.root as Record<string, unknown> | undefined
  const rootType = typeof rootObj?.type === "string" ? rootObj.type : undefined
  const kind = detectWorkflowKind(rootType)
  const varCount = detail?.variables?.length ?? 0

  if (kind === "statemachine") {
    return {
      kind,
      summaryText: t("workflowsUi.definitions.preview.statesAndTransitions", {
        states: countArrayProp(rootObj, "states"),
        transitions: countArrayProp(rootObj, "transitions"),
      }),
      varCount,
    }
  }
  const activityCount = countArrayProp(rootObj, "activities")
  const unit = activityCount === 1 ? "step" : "steps"
  return { kind, summaryText: `${activityCount} ${unit}`, varCount }
}

type DefinitionPreviewActionProps = Pick<
  DefinitionPreviewPanelProps,
  "onOpenStudio" | "onRunTest" | "onPublish" | "onRetract" | "onExport" | "onDelete"
>

function DefinitionPreviewMetadataGrid({
  defId,
  summary,
  varCount,
}: Readonly<{
  defId: string
  summary: LinkedWorkflowDefinitionSummary
  varCount: number
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="grid grid-cols-2 gap-2.5 rounded-xl border bg-muted/20 p-3 text-xs">
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.definition_id", { defaultValue: "Definition ID" })}
        </span>
        <p className="mt-0.5 truncate font-mono font-medium">{defId}</p>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.created", { defaultValue: "Created" })}
        </span>
        <p className="mt-0.5 truncate font-medium">{formatRelativeTimestamp(summary.createdAt)}</p>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.materializer", { defaultValue: "Materializer" })}
        </span>
        <p className="mt-0.5 truncate font-medium">{summary.materializerName || "Json"}</p>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.variables", { defaultValue: "Variables" })}
        </span>
        <p className="mt-0.5 truncate font-medium">
          {varCount} {_resumeT("workflows.text.resume_9bc7938261", { defaultValue: "defined" })}
        </p>
      </div>
    </div>
  )
}

function DefinitionPreviewScrollContent({
  summary,
  defId,
  detail,
  versions,
  onOpenStudio,
  onRunTest,
  onPublish,
  onRetract,
  onExport,
  onDelete,
}: Readonly<
  DefinitionPreviewActionProps & {
    summary: LinkedWorkflowDefinitionSummary
    defId: string
    detail: LinkedWorkflowDefinitionModel | null | undefined
    versions: LinkedWorkflowDefinitionSummary[]
  }
>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const { kind, summaryText, varCount } = resolveDefinitionCounts(detail, workflowT)

  return (
    <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <DefinitionPublishBadge
            isPublished={summary.isPublished}
            isReadonly={summary.isReadonly}
          />
          <Badge variant="outline" className="text-xs">
            {workflowKindLabel(kind)}
          </Badge>
          <Badge variant="secondary" className="font-mono text-xs">
            {_resumeT("workflows.text.resume_60c1b3ddc2", { defaultValue: "Version v" })}
            {summary.version ?? 1}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {summaryText}
          </Badge>
        </div>

        <DefinitionPreviewActions
          summary={summary}
          defId={defId}
          onOpenStudio={onOpenStudio}
          onRunTest={onRunTest}
          onPublish={onPublish}
          onRetract={onRetract}
          onExport={onExport}
        />

        <DefinitionPreviewMetadataGrid defId={defId} summary={summary} varCount={varCount} />

        <DefinitionPreviewLabelsAndVersions
          summary={summary}
          labelTargetId={summary.id ?? defId}
          versions={versions}
        />

        {!summary.isReadonly && (
          <div className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => onDelete(summary)}
            >
              <Trash2Icon className="size-3.5" />
              {workflowT("workflows.text.delete_workflow_definition", {
                defaultValue: "Delete Workflow Definition",
              })}
            </Button>
          </div>
        )}
      </div>
    </ScrollArea>
  )
}

export function DefinitionPreviewPanel({
  summary,
  open,
  onOpenChange,
  ...actionProps
}: Readonly<DefinitionPreviewPanelProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const defId = summary ? (summary.definitionId ?? summary.id ?? null) : null
  const activeId = open ? defId : null
  const detailQuery = useWorkflowDefinitionDetail(activeId)
  const versionsQuery = useWorkflowDefinitionVersions(activeId)

  if (!summary || !defId) return null

  return (
    <WorkflowResponsivePanel
      open={open}
      onOpenChange={onOpenChange}
      title={summary.name || workflowT("workflows.text.resume_b22ae037d3")}
      description={summary.description || defId}
      fullPageLabel={workflowT("workflowsUi.definitions.preview.editInStudio")}
      onOpenFullPage={() => actionProps.onOpenStudio(defId)}
    >
      <DefinitionPreviewScrollContent
        summary={summary}
        defId={defId}
        detail={detailQuery.data}
        versions={versionsQuery.data ?? []}
        {...actionProps}
      />
    </WorkflowResponsivePanel>
  )
}
