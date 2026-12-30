import { ChevronRightIcon, LayersIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import { workflowKindLabel } from "@/lib/workflows/elsa-multi-kind"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaWorkflowKind } from "@/lib/workflows/workflow-types"

export function InlineTitleOrBreadcrumb(
  props: Readonly<{
    title: string
    version?: number | string
    instanceId?: string
    duration: number | null
    subflowPath: SubflowPathSegment[]
    activeKind: ElsaWorkflowKind
    onNavigateSubflow: (targetIndex: number) => void
  }>
) {
  const { title, version, instanceId, duration, subflowPath, activeKind, onNavigateSubflow } = props
  if (subflowPath.length > 0) {
    return (
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto text-xs">
        <LayersIcon className="size-3.5 shrink-0 text-primary" />
        <button
          type="button"
          onClick={() => onNavigateSubflow(-1)}
          className="max-w-[140px] shrink-0 truncate rounded px-1 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {title}
        </button>
        {subflowPath.map((seg, idx) => {
          const isLast = idx === subflowPath.length - 1
          return (
            <div key={`${seg.nodeId}-${seg.slotKey}`} className="flex shrink-0 items-center gap-1">
              <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground" />
              <button
                type="button"
                disabled={isLast}
                onClick={() => onNavigateSubflow(idx)}
                className={
                  isLast
                    ? "max-w-[180px] truncate rounded bg-muted px-1.5 py-0.5 font-semibold text-foreground"
                    : "max-w-[120px] truncate rounded px-1 py-0.5 font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                }
              >
                {seg.label}
              </button>
            </div>
          )
        })}
        <Badge variant="outline" className="ml-1 hidden shrink-0 text-[10px] sm:inline-flex">
          {workflowKindLabel(activeKind)}
        </Badge>
      </div>
    )
  }

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 truncate text-sm font-semibold">{title}</span>
        <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
          v{version ?? 1}
        </Badge>
      </div>
      <p className="hidden truncate font-mono text-[11px] text-muted-foreground sm:block">
        #{instanceId?.slice(0, 16)} · {formatDurationMs(duration)}
      </p>
    </div>
  )
}
