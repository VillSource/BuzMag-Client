import type { TFunction } from "i18next"
import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  CircleDashedIcon,
  ClockIcon,
  Loader2Icon,
  LogInIcon,
  LogOutIcon,
  TimerIcon,
  UserCheckIcon,
  ZapIcon,
} from "lucide-react"
import {
  INSPECT_STATUS_STYLES,
  resolveInspectAccentClass,
} from "@/lib/workflows/elsa-inspect-styles"
import { formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import type {
  InspectExecutionStatus,
  NodeInspectMeta,
  WaitingActionSummary,
} from "@/lib/workflows/workflow-types"

export function InspectStatusIcon({
  status,
  className,
}: Readonly<{
  status: InspectExecutionStatus
  className?: string
}>) {
  const sizeClass = className ?? "size-3 shrink-0"
  if (status === "completed") return <CheckCircle2Icon className={sizeClass} />
  if (status === "waiting") return <ClockIcon className={sizeClass} />
  if (status === "running") return <Loader2Icon className={cn(sizeClass, "animate-spin")} />
  if (status === "faulted") return <AlertTriangleIcon className={sizeClass} />
  return <CircleDashedIcon className={sizeClass} />
}

export function InspectStatusPill({
  status,
  compact,
}: Readonly<{
  status: InspectExecutionStatus
  compact?: boolean
}>) {
  const { t } = useTranslation()
  const info = INSPECT_STATUS_STYLES[status]
  const key = compact && status === "waiting" ? "waiting_compact" : status
  const label = t(`workflows.text.inspect_${key}`, {
    defaultValue: compact && status === "waiting" ? "Waiting" : info.label,
  })
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
        info.pillClass
      )}
    >
      {status === "waiting" ? (
        <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />
      ) : (
        <InspectStatusIcon status={status} className="size-2.5 shrink-0" />
      )}
      {label}
    </span>
  )
}

export function InspectOrderChip({
  visitOrder,
  visitCount,
}: Readonly<{
  visitOrder?: number
  visitCount: number
}>) {
  if (!visitOrder && visitCount <= 1) return null
  return (
    <div className="flex shrink-0 items-center gap-1">
      {visitOrder !== undefined && (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground/10 px-1 font-mono text-[10px] font-bold text-foreground">
          #{visitOrder}
        </span>
      )}
      {visitCount > 1 && (
        <span className="rounded bg-muted px-1 font-mono text-[10px] font-semibold text-muted-foreground">
          ×{visitCount}
        </span>
      )}
    </div>
  )
}

function WaitingActionIcon({ kind }: Readonly<{ kind: WaitingActionSummary["kind"] }>) {
  if (kind === "timer") return <TimerIcon className="size-2.5 shrink-0" />
  if (kind === "user") return <UserCheckIcon className="size-2.5 shrink-0" />
  return <ZapIcon className="size-2.5 shrink-0" />
}

export function InspectWaitingChips({
  actions,
}: Readonly<{
  actions?: WaitingActionSummary[]
}>) {
  const { t: _resumeT } = useResumeTranslation()
  if (!actions || actions.length === 0) return null
  return (
    <div className="mt-1 flex flex-col gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1.5">
      <span className="text-[10px] font-medium text-sky-700 dark:text-sky-300">
        {_resumeT("workflows.text.resume_e5275e80e0", { defaultValue: "Waiting for:" })}
      </span>
      <div className="flex flex-wrap gap-1">
        {actions.slice(0, 3).map((act) => (
          <span
            key={act.id}
            className="inline-flex max-w-full items-center gap-1 rounded-md border border-sky-500/35 bg-background/90 px-1.5 py-0.5 text-[10px] font-semibold text-foreground"
          >
            <WaitingActionIcon kind={act.kind} />
            <span className="truncate">{act.label}</span>
          </span>
        ))}
        {actions.length > 3 && (
          <span className="px-1 text-[10px] font-medium text-sky-700 dark:text-sky-300">
            +{actions.length - 3}{" "}
            {_resumeT("workflows.text.resume_e7c95b4c28", { defaultValue: "more" })}
          </span>
        )}
      </div>
    </div>
  )
}

function resolveFooterLabel(meta: NodeInspectMeta, t: TFunction): string {
  if (meta.status === "waiting") return "Elapsed"
  if (meta.visitCount > 1) {
    return t("workflowsUi.canvas.inspect.visitedCount", { count: meta.visitCount })
  }
  return t("workflowsUi.canvas.inspect.visitedOnce")
}

export function InspectCardFooter({ meta }: Readonly<{ meta: NodeInspectMeta }>) {
  const { t } = useTranslation()
  if (meta.status === "unreached") return null
  const hasDuration = meta.durationMs !== null && meta.durationMs !== undefined
  return (
    <div className="flex items-center justify-between gap-2 border-t bg-muted/30 px-3 py-1 text-[10px] text-muted-foreground">
      <span>{resolveFooterLabel(meta, t)}</span>
      {hasDuration && (
        <span className="font-mono font-medium text-foreground/80">
          {formatDurationMs(meta.durationMs)}
        </span>
      )}
    </div>
  )
}

function resolveStateRoleTag(isInitial: boolean, isTerminal: boolean): string | null {
  if (isInitial) return "Start"
  return isTerminal ? "End" : null
}

export function InspectStateCardBody({
  label,
  isInitial,
  isTerminal,
  entryName,
  exitName,
  inspectMeta,
}: Readonly<{
  label: string
  isInitial: boolean
  isTerminal: boolean
  entryName: string | null
  exitName: string | null
  inspectMeta: NodeInspectMeta
}>) {
  const roleTag = resolveStateRoleTag(isInitial, isTerminal)
  return (
    <>
      <div className={cn("h-1.5 w-full", resolveInspectAccentClass(inspectMeta.status))} />
      <div className="flex items-center justify-between gap-2 border-b bg-muted/20 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <InspectOrderChip
            visitOrder={inspectMeta.visitOrder}
            visitCount={inspectMeta.visitCount}
          />
          {roleTag && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {roleTag}
            </span>
          )}
        </div>
        <InspectStatusPill status={inspectMeta.status} />
      </div>

      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        <div className="truncate text-sm font-semibold">{label}</div>
        {(entryName || exitName) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            {entryName && (
              <span className="inline-flex items-center gap-1 truncate">
                <LogInIcon className="size-3 shrink-0" />
                {entryName}
              </span>
            )}
            {exitName && (
              <span className="inline-flex items-center gap-1 truncate">
                <LogOutIcon className="size-3 shrink-0" />
                {exitName}
              </span>
            )}
          </div>
        )}
        {inspectMeta.faultMessage && (
          <div className="flex items-start gap-1 rounded-md border border-destructive/35 bg-destructive/10 px-2 py-1 text-[10px] text-destructive">
            <AlertTriangleIcon className="mt-0.5 size-3 shrink-0" />
            <span className="line-clamp-2 break-words">{inspectMeta.faultMessage}</span>
          </div>
        )}
        <InspectWaitingChips actions={inspectMeta.waitingActions} />
      </div>

      <InspectCardFooter meta={inspectMeta} />
    </>
  )
}
