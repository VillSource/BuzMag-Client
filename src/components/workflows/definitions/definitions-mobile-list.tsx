import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { CopyIcon, PencilRulerIcon, PlayIcon } from "lucide-react"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DefinitionPublishBadge } from "@/components/workflows/shared/workflow-status-badges"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"

export interface DefinitionsMobileListProps {
  items: LinkedWorkflowDefinitionSummary[]
  onPreviewRow: (item: LinkedWorkflowDefinitionSummary) => void
  onOpenStudio: (definitionId: string) => void
  onClone: (item: LinkedWorkflowDefinitionSummary) => void
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
}

export function DefinitionsMobileList({
  items,
  onPreviewRow,
  onOpenStudio,
  onClone,
  onRunTest,
}: Readonly<DefinitionsMobileListProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-col gap-2.5 p-3">
      {items.map((item) => {
        const defId = item.definitionId ?? item.id ?? ""
        return (
          <div
            key={item.id ?? defId}
            className="flex flex-col gap-2.5 rounded-2xl border bg-card p-3.5 shadow-2xs transition-colors active:bg-accent/40"
          >
            <button
              type="button"
              onClick={() => onPreviewRow(item)}
              className="flex w-full cursor-pointer items-start justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">
                  {item.name || workflowT("workflows.text.resume_b22ae037d3")}
                </div>
                <p className="mt-0.5 line-clamp-2 break-words text-xs text-muted-foreground">
                  {item.description || defId}
                </p>
              </div>
              <div className="shrink-0">
                <DefinitionPublishBadge
                  isPublished={item.isPublished}
                  isReadonly={item.isReadonly}
                />
              </div>
            </button>

            <div className="flex items-center justify-between gap-2 border-t pt-2.5">
              <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="secondary" className="shrink-0 font-mono text-[11px]">
                  v{item.version ?? 1}
                </Badge>
                <span className="truncate">{formatRelativeTimestamp(item.createdAt)}</span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onRunTest(item)}
                >
                  <PlayIcon className="size-3.5 text-emerald-600" />
                  {workflowT("workflows.text.run", { defaultValue: "Run" })}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={workflowT("workflows.text.clone_workflow")}
                  onClick={() => onClone(item)}
                >
                  <CopyIcon className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onOpenStudio(defId)}
                >
                  <PencilRulerIcon className="size-3.5" />
                  {workflowT("workflows.text.studio", { defaultValue: "Studio" })}
                </Button>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
