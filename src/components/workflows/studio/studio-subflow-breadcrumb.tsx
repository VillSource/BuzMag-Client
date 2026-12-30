import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { ChevronLeftIcon, ChevronRightIcon, LayersIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { workflowKindLabel } from "@/lib/workflows/elsa-multi-kind"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaWorkflowKind } from "@/lib/workflows/workflow-types"

export interface StudioSubflowBreadcrumbProps {
  rootLabel: string
  path: SubflowPathSegment[]
  activeKind?: ElsaWorkflowKind
  canSwitchKind?: boolean
  onSwitchKind?: (kind: "flowchart" | "sequence") => void
  onNavigate: (targetIndex: number) => void
}

export function StudioSubflowBreadcrumb({
  rootLabel,
  path,
  activeKind,
  canSwitchKind,
  onSwitchKind,
  onNavigate,
}: Readonly<StudioSubflowBreadcrumbProps>) {
  const { t: _resumeT } = useResumeTranslation()
  if (path.length === 0) return null
  const nextKind: "flowchart" | "sequence" = activeKind === "sequence" ? "flowchart" : "sequence"

  return (
    <nav
      aria-label={_resumeT("workflows.text.resume_41d0c3c5d7", {
        defaultValue: "Sub-workflow navigation",
      })}
      className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b bg-muted/30 px-3 py-1.5 text-xs md:px-4"
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-6 shrink-0 px-2 text-xs"
        onClick={() => onNavigate(path.length - 2)}
      >
        <ChevronLeftIcon className="size-3.5" />
        {_resumeT("workflows.text.resume_b52b36b726", { defaultValue: "Back" })}
      </Button>

      <div className="mx-1 h-4 w-px shrink-0 bg-border" />

      <LayersIcon className="size-3.5 shrink-0 text-primary" />

      <button
        type="button"
        onClick={() => onNavigate(-1)}
        className="max-w-[160px] shrink-0 truncate rounded px-1.5 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        {rootLabel || _resumeT("workflowsUi.studio.subflow.root")}
      </button>

      {path.map((segment, index) => {
        const isLast = index === path.length - 1
        return (
          <div
            key={`${segment.nodeId}-${segment.slotKey}`}
            className="flex min-w-0 items-center gap-1"
          >
            <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <button
              type="button"
              disabled={isLast}
              onClick={() => onNavigate(index)}
              className={
                isLast
                  ? "max-w-[200px] truncate rounded bg-background px-1.5 py-0.5 font-semibold text-foreground shadow-2xs ring-1 ring-border"
                  : "max-w-[160px] truncate rounded px-1.5 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              }
            >
              {segment.label}
            </button>
          </div>
        )
      })}

      {activeKind && (
        <div className="ml-auto flex shrink-0 items-center gap-1.5 pl-2">
          <Badge variant="outline" className="text-[10px]">
            {workflowKindLabel(activeKind)}
          </Badge>
          {canSwitchKind && onSwitchKind && activeKind !== "statemachine" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px]"
              onClick={() => onSwitchKind(nextKind)}
            >
              {_resumeT("workflows.text.resume_87de32553c", { defaultValue: "Switch to" })}{" "}
              {workflowKindLabel(nextKind)}
            </Button>
          )}
        </div>
      )}
    </nav>
  )
}
