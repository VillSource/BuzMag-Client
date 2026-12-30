import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import {
  AlertTriangleIcon,
  BanIcon,
  BoxIcon,
  CheckCircle2Icon,
  ClockIcon,
  Code2Icon,
  DatabaseIcon,
  GitBranchIcon,
  GlobeIcon,
  Loader2Icon,
  LockIcon,
  MailIcon,
  PauseCircleIcon,
  RepeatIcon,
  TerminalIcon,
  ZapIcon,
} from "lucide-react"
import type { ActivityStatusKey } from "@/api/generated/types/ActivityStatus"
import type { WorkflowStatusKey } from "@/api/generated/types/WorkflowStatus"
import type { WorkflowSubStatusKey } from "@/api/generated/types/WorkflowSubStatus"
import { Badge } from "@/components/ui/badge"
import type { CategoryIconKey, WorkflowLabelModel } from "@/lib/workflows/workflow-types"

export function CategoryIcon({
  iconKey,
  className,
}: Readonly<{
  iconKey: CategoryIconKey
  className?: string
}>) {
  switch (iconKey) {
    case "globe":
      return <GlobeIcon className={className} />
    case "git-branch":
      return <GitBranchIcon className={className} />
    case "repeat":
      return <RepeatIcon className={className} />
    case "clock":
      return <ClockIcon className={className} />
    case "terminal":
      return <TerminalIcon className={className} />
    case "mail":
      return <MailIcon className={className} />
    case "code":
      return <Code2Icon className={className} />
    case "database":
      return <DatabaseIcon className={className} />
    case "zap":
      return <ZapIcon className={className} />
    default:
      return <BoxIcon className={className} />
  }
}

export function DefinitionPublishBadge({
  isPublished,
  isReadonly,
}: Readonly<{
  isPublished?: boolean
  isReadonly?: boolean
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (isReadonly) {
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <LockIcon className="size-3" />
        {workflowT("workflows.text.system", { defaultValue: "System" })}
      </Badge>
    )
  }
  if (isPublished) {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      >
        <span className="size-1.5 rounded-full bg-emerald-500" />
        {workflowT("workflows.text.published")}
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
    >
      <span className="size-1.5 rounded-full bg-amber-500" />
      {workflowT("workflowsUi.shared.badge.draft")}
    </Badge>
  )
}

export function InstanceStatusBadge({
  status,
  subStatus,
}: Readonly<{
  status?: WorkflowStatusKey
  subStatus?: WorkflowSubStatusKey
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const effective = String(subStatus || status || "Unknown")
  if (effective === "Faulted") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-destructive/40 bg-destructive/10 text-destructive"
      >
        <AlertTriangleIcon className="size-3" />
        {workflowT("workflows.text.faulted", { defaultValue: "Faulted" })}
      </Badge>
    )
  }
  if (effective === "Cancelled") {
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <BanIcon className="size-3" />
        {workflowT("workflows.text.cancelled", { defaultValue: "Cancelled" })}
      </Badge>
    )
  }
  if (effective === "Suspended") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300"
      >
        <PauseCircleIcon className="size-3" />
        {workflowT("workflows.text.suspended", { defaultValue: "Suspended" })}
      </Badge>
    )
  }
  if (status === "Running" || effective === "Executing" || effective === "Pending") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300"
      >
        <Loader2Icon className="size-3 animate-spin" />
        {workflowT(
          effective === "Pending" ? "workflows.text.status_pending" : "approvals.status.Running"
        )}
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
    >
      <CheckCircle2Icon className="size-3" />
      {workflowT("workflows.text.finished", { defaultValue: "Finished" })}
    </Badge>
  )
}

export function ActivityStatusBadge({
  status,
}: Readonly<{
  status?: ActivityStatusKey
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (status === "Faulted") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-destructive/40 bg-destructive/10 text-[11px] text-destructive"
      >
        <AlertTriangleIcon className="size-3" />
        {workflowT("workflows.text.faulted", { defaultValue: "Faulted" })}
      </Badge>
    )
  }
  if (status === "Running") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-sky-500/35 bg-sky-500/10 text-[11px] text-sky-700 dark:text-sky-300"
      >
        <Loader2Icon className="size-3 animate-spin" />
        {workflowT("workflows.text.running", { defaultValue: "Running" })}
      </Badge>
    )
  }
  if (status === "Canceled") {
    return (
      <Badge variant="outline" className="text-[11px] text-muted-foreground">
        {workflowT("workflows.text.canceled", { defaultValue: "Canceled" })}
      </Badge>
    )
  }
  if (status === "Pending") {
    return (
      <Badge
        variant="outline"
        className="border-amber-500/35 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-300"
      >
        {workflowT("workflows.text.pending", { defaultValue: "Pending" })}
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300"
    >
      <CheckCircle2Icon className="size-3" />
      {workflowT("workflows.text.completed", { defaultValue: "Completed" })}
    </Badge>
  )
}

export function WorkflowLabelPill({
  label,
  className,
}: Readonly<{
  label: WorkflowLabelModel
  className?: string
}>) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        className
      )}
      style={{
        borderColor: `${label.color}55`,
        backgroundColor: `${label.color}18`,
      }}
    >
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: label.color }} />
      <span className="truncate">{label.name}</span>
    </span>
  )
}
