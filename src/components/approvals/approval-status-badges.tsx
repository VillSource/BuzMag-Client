import { cn } from "cn"
import type { WorkflowTaskDtoStatusEnumKey } from "@/api/generated/types/WorkflowTaskDto"
import { Badge } from "@/components/ui/badge"

const STATUS_BADGE_CLASSES: Record<WorkflowTaskDtoStatusEnumKey, string> = {
  Pending: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Completed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Cancelled: "border-muted-foreground/30 bg-muted text-muted-foreground",
}

function getDecisionBadgeClass(actionTaken: string): string {
  const lower = actionTaken.toLowerCase()
  if (lower.includes("reject") || lower.includes("deny") || lower.includes("decline")) {
    return "border-destructive/40 bg-destructive/10 text-destructive"
  }
  if (lower.includes("approve") || lower.includes("accept")) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
  }
  return "border-primary/30 bg-primary/10 text-primary"
}

export function ApprovalStatusBadge({
  status,
  className,
}: Readonly<{
  status: WorkflowTaskDtoStatusEnumKey
  className?: string
}>) {
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_BADGE_CLASSES[status], className)}>
      {status}
    </Badge>
  )
}

export function ApprovalDecisionBadge({
  actionTaken,
  className,
}: Readonly<{
  actionTaken: string | null | undefined
  className?: string
}>) {
  const trimmed = actionTaken?.trim()
  if (!trimmed) {
    return null
  }
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", getDecisionBadgeClass(trimmed), className)}
    >
      {trimmed}
    </Badge>
  )
}
