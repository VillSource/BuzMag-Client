import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { DownloadIcon, PencilRulerIcon, PlayIcon, RocketIcon, UndoDotIcon } from "lucide-react"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { Button } from "@/components/ui/button"
import {
  DefinitionPublishBadge,
  WorkflowLabelPill,
} from "@/components/workflows/shared/workflow-status-badges"
import {
  useDefinitionLabelsQuery,
  useWorkflowLabelMutations,
  useWorkflowLabelsQuery,
} from "@/hooks/use-workflow-labels"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"

export function DefinitionPreviewActions({
  summary,
  defId,
  onOpenStudio,
  onRunTest,
  onPublish,
  onRetract,
  onExport,
}: Readonly<{
  summary: LinkedWorkflowDefinitionSummary
  defId: string
  onOpenStudio: (definitionId: string) => void
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
  onPublish: (definitionId: string) => void
  onRetract: (definitionId: string) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" onClick={() => onOpenStudio(defId)}>
        <PencilRulerIcon className="size-3.5" />
        {workflowT("workflows.text.open_visual_studio", { defaultValue: "Open Visual Studio" })}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => onRunTest(summary)}>
        <PlayIcon className="size-3.5 text-emerald-600" />
        {workflowT("workflows.text.run", { defaultValue: "Run" })}
      </Button>
      {!summary.isReadonly &&
        (summary.isPublished ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onRetract(defId)}>
            <UndoDotIcon className="size-3.5" />
            {workflowT("workflows.text.unpublish", { defaultValue: "Unpublish" })}
          </Button>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={() => onPublish(defId)}>
            <RocketIcon className="size-3.5" />
            {workflowT("workflows.text.publish", { defaultValue: "Publish" })}
          </Button>
        ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onExport(summary)}>
        <DownloadIcon className="size-3.5" />
        {workflowT("workflows.text.export", { defaultValue: "Export" })}
      </Button>
    </div>
  )
}

export function DefinitionPreviewLabelsAndVersions({
  summary,
  labelTargetId,
  versions,
}: Readonly<{
  summary: LinkedWorkflowDefinitionSummary
  labelTargetId: string
  versions: LinkedWorkflowDefinitionSummary[]
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const { labels } = useWorkflowLabelsQuery()
  const { labelIds } = useDefinitionLabelsQuery(labelTargetId)
  const { assignDefinitionLabels, isAssigningLabels } = useWorkflowLabelMutations()

  const toggleLabel = (id: string) => {
    const next = labelIds.includes(id) ? labelIds.filter((item) => item !== id) : [...labelIds, id]
    void assignDefinitionLabels(labelTargetId, next)
  }

  return (
    <>
      {labels.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold">
            {workflowT("workflows.text.assigned_labels", { defaultValue: "Assigned Labels" })}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {labels.map((lbl) => {
              const active = labelIds.includes(lbl.id)
              return (
                <button
                  key={lbl.id}
                  type="button"
                  disabled={summary.isReadonly || isAssigningLabels}
                  onClick={() => toggleLabel(lbl.id)}
                  className={`max-w-full rounded-full transition-opacity ${
                    active ? "ring-2 ring-primary/40" : "opacity-50 hover:opacity-100"
                  }`}
                >
                  <WorkflowLabelPill label={lbl} />
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold">
          {_resumeT("workflows.text.resume_b7037fc28a", { defaultValue: "Version History (" })}
          {versions.length})
        </span>
        <div className="flex flex-col gap-1.5">
          {versions.slice(0, 6).map((ver) => (
            <div
              key={ver.id ?? ver.version}
              className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold">v{ver.version}</span>
                <DefinitionPublishBadge isPublished={ver.isPublished} isReadonly={ver.isReadonly} />
              </div>
              <span className="text-muted-foreground">
                {formatRelativeTimestamp(ver.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
