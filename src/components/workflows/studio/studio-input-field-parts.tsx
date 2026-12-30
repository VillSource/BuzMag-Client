import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertTriangleIcon, Link2Icon } from "lucide-react"
import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { readActivityInputValue } from "@/lib/workflows/elsa-expression-codec"
import type { ElsaActivityJson } from "@/lib/workflows/workflow-types"

function isLocalEventEnabled(activity: ElsaActivityJson): boolean {
  const raw = activity.isLocalEvent
  if (raw === true) return true
  if (typeof raw !== "object" || raw === null) return false
  const expr = (raw as { expression?: { value?: unknown } }).expression
  return expr?.value === true || expr?.value === "true"
}

function isCorrelationInput(descriptor: InputDescriptor): boolean {
  return descriptor.name?.toLowerCase() === "correlationid"
}

function isEmptyCorrelation(decoded: ReturnType<typeof readActivityInputValue>): boolean {
  if (decoded.memoryReferenceId) return false
  return (
    decoded.value === null ||
    decoded.value === undefined ||
    (typeof decoded.value === "string" && decoded.value.trim() === "")
  )
}

export function InputFieldHeader({
  title,
  typeName,
  syntax,
  isWrapped,
  disabled,
  syntaxChoices,
  onChangeSyntax,
}: Readonly<{
  title: string
  typeName: string
  syntax: string
  isWrapped: boolean
  disabled: boolean
  syntaxChoices: Array<{ value: string; label: string }>
  onChangeSyntax: (nextSyntax: string) => void
}>) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1.5">
        <Label className="truncate text-xs font-semibold">{title}</Label>
        <span className="shrink-0 rounded bg-muted px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
          {typeName}
        </span>
      </div>
      {isWrapped && (
        <Select
          value={syntax}
          disabled={disabled}
          onValueChange={(next) => next && onChangeSyntax(next)}
        >
          <SelectTrigger size="sm" className="h-6 max-w-[140px] shrink-0 px-2 text-[11px]">
            <SelectValue>
              {syntaxChoices.find((c) => c.value === syntax)?.label ?? syntax}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            {syntaxChoices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

export function CorrelationIdHint({
  activity,
  descriptor,
  decoded,
  disabled,
  onUseCurrent,
}: Readonly<{
  activity: ElsaActivityJson
  descriptor: InputDescriptor
  decoded: ReturnType<typeof readActivityInputValue>
  disabled: boolean
  onUseCurrent: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (!isCorrelationInput(descriptor)) return null
  const showWarning =
    /PublishEvent/i.test(activity.type) &&
    isEmptyCorrelation(decoded) &&
    !isLocalEventEnabled(activity)
  return (
    <div className="flex flex-col gap-1.5 pt-0.5">
      {showWarning && (
        <div className="flex items-start gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[11px] leading-snug text-amber-700 dark:text-amber-300">
          <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
          <span>
            {workflowT(
              "workflows.text.empty_correlation_id_triggers_all_waiting_instances_with_this_event_na",
              {
                defaultValue:
                  "Empty correlation ID triggers all waiting instances with this event name.",
              }
            )}
          </span>
        </div>
      )}
      {!disabled && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 self-start px-1.5 text-[11px] text-primary"
          onClick={onUseCurrent}
        >
          <Link2Icon className="size-3" />
          {workflowT("workflows.text.use_current_correlation_id", {
            defaultValue: "Use current correlation ID",
          })}
        </Button>
      )}
    </div>
  )
}
