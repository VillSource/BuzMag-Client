import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import type { WorkflowTaskDtoExecutionStatusEnumKey } from "@/api/generated/types/WorkflowTaskDto"
import { Badge } from "@/components/ui/badge"

const EXECUTION_STATUS_CLASSES: Record<WorkflowTaskDtoExecutionStatusEnumKey, string> = {
  Starting: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Running: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Completed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Cancelled: "border-muted-foreground/30 bg-muted text-muted-foreground",
  Failed: "border-destructive/40 bg-destructive/10 text-destructive",
}

const ASSIGNMENT_STATUS_CLASSES: Record<string, string> = {
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  completed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  superseded: "border-muted-foreground/30 bg-muted text-muted-foreground",
  cancelled: "border-muted-foreground/30 bg-muted text-muted-foreground",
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
  status: WorkflowTaskDtoExecutionStatusEnumKey
  className?: string
}>) {
  const { t } = useTranslation()
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", EXECUTION_STATUS_CLASSES[status], className)}
    >
      {t(`approvals.status.${status}`, { defaultValue: status })}
    </Badge>
  )
}

export function ApprovalAssignmentStatusBadge({
  status,
  className,
}: Readonly<{
  status: string | null | undefined
  className?: string
}>) {
  const { t } = useTranslation()
  const trimmed = status?.trim()
  if (!trimmed) {
    return null
  }
  const known = trimmed.toLowerCase()
  const colorClass =
    ASSIGNMENT_STATUS_CLASSES[trimmed.toLowerCase()] ??
    "border-muted-foreground/30 bg-muted text-muted-foreground"
  return (
    <Badge variant="outline" className={cn("font-medium", colorClass, className)}>
      {t(`workflows.text.assignment_${known}`, { defaultValue: trimmed })}
    </Badge>
  )
}

export function ApprovalBusinessStatusBadge({
  status,
  className,
}: Readonly<{
  status: string | null | undefined
  className?: string
}>) {
  const trimmed = status?.trim()
  if (!trimmed) {
    return null
  }
  return (
    <Badge variant="secondary" className={cn("font-medium", className)}>
      {trimmed}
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
