import { cn } from "cn"
import { ActivityIcon, AlertTriangleIcon, CheckCircle2Icon } from "lucide-react"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function resolvePillClass(status: string, selected: boolean): string {
  const ring = selected ? "ring-2 ring-primary/40 " : ""
  if (status === "Running") {
    return `${ring}border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300`
  }
  if (status === "Faulted") {
    return `${ring}border-destructive/50 bg-destructive/10 text-destructive`
  }
  return `${ring}border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300`
}

function StateStatusIcon({ status }: { status: string }) {
  if (status === "Running") {
    return <ActivityIcon className="size-3 shrink-0 animate-pulse" />
  }
  if (status === "Faulted") {
    return <AlertTriangleIcon className="size-3 shrink-0" />
  }
  return <CheckCircle2Icon className="size-3 shrink-0" />
}

export function InstanceStateTrackerBar({
  kind,
  nodes,
  selectedNodeId,
  onSelectState,
}: {
  kind: string
  nodes: ElsaCanvasNode[]
  selectedNodeId: string | null
  onSelectState: (stateId: string) => void
}) {
  if (kind !== "statemachine" || nodes.length === 0) return null

  const visited = nodes.filter((n) => Boolean(n.data.execution))
  const current = nodes.find((n) => n.data.execution?.status === "Running")

  return (
    <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b bg-muted/20 px-3 py-1.5 text-xs">
      <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
        States {visited.length}/{nodes.length}
      </span>

      {current && (
        <button
          type="button"
          title="Center canvas on current state"
          onClick={() => onSelectState(current.id)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors",
            resolvePillClass("Running", selectedNodeId === current.id)
          )}
        >
          <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />
          Current: {current.data.label}
        </button>
      )}

      {visited
        .filter((n) => n.id !== current?.id)
        .map((node) => {
          const status = node.data.execution?.status ?? "Completed"
          const count = node.data.execution?.executionCount ?? 1
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectState(node.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors hover:brightness-95",
                resolvePillClass(status, selectedNodeId === node.id)
              )}
            >
              <StateStatusIcon status={status} />
              <span className="max-w-[140px] truncate">{node.data.label}</span>
              {count > 1 && <span className="font-mono text-[10px] opacity-80">×{count}</span>}
            </button>
          )
        })}
    </div>
  )
}
