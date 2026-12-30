import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertTriangleIcon, CheckCircle2Icon } from "lucide-react"
import type { LeaveCalculationResultDto } from "@/api/generated/types/LeaveCalculationResultDto"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { useLeaveUnitTypeOptions } from "@/hooks/use-leave-options"
import { getOptionLabel, useEffectiveDayTypeOptions } from "@/hooks/use-time-attendance-options"
import { formatLeaveUnits } from "@/lib/people/leave-helpers"

export interface LeavePreviewCardProps {
  preview: LeaveCalculationResultDto | null
  isLoading: boolean
  errorMessage?: string | null
}

function PreviewAlerts({ preview }: Readonly<{ preview: LeaveCalculationResultDto }>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      {preview.hasOverlap && (
        <div className="text-xs font-medium text-amber-700 dark:text-amber-400">
          {tPeople("people.text_036a6d1183")}
        </div>
      )}
      {!preview.hasSufficientBalance && (
        <div className="text-xs font-medium text-rose-700 dark:text-rose-400">
          {tPeople("people.text_01f9d404c4")}
        </div>
      )}
      {preview.validationErrors.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-4 text-xs text-destructive">
          {preview.validationErrors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      )}
    </>
  )
}

export function LeavePreviewCard({
  preview,
  isLoading,
  errorMessage,
}: Readonly<LeavePreviewCardProps>) {
  const { t: tPeople } = useTranslation()

  const unitEnum = useLeaveUnitTypeOptions()
  const dayTypeEnum = useEffectiveDayTypeOptions()
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
        <Spinner className="size-3.5" />
        {tPeople("people.text_2d19602a55")}
      </div>
    )
  }
  if (errorMessage) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
        <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
        <span>{errorMessage}</span>
      </div>
    )
  }
  if (!preview) {
    return null
  }

  const remaining = Number(preview.availableBalance) - Number(preview.totalUnits)
  const hasErrors =
    preview.validationErrors.length > 0 || preview.hasOverlap || !preview.hasSufficientBalance

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border bg-muted/20 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          {hasErrors ? (
            <AlertTriangleIcon className="size-4 text-amber-600" />
          ) : (
            <CheckCircle2Icon className="size-4 text-emerald-600" />
          )}
          <span>{tPeople("people.text_2eb6cbd691")}</span>
        </div>
        <Badge variant="secondary" className="font-mono text-xs">
          {formatLeaveUnits(
            preview.totalUnits,
            getOptionLabel(unitEnum.labelMap, preview.unitType)
          )}
        </Badge>
      </div>
      <div className="grid grid-cols-3 gap-2 rounded-md border bg-background p-2 text-center text-xs">
        <div>
          <div className="font-semibold tabular-nums">
            {formatLeaveUnits(preview.availableBalance)}
          </div>
          <div className="text-[10px] text-muted-foreground">
            {tPeople("people.text_7c62a14244")}
          </div>
        </div>
        <div>
          <div className="font-semibold tabular-nums">-{formatLeaveUnits(preview.totalUnits)}</div>
          <div className="text-[10px] text-muted-foreground">
            {tPeople("people.text_c26bf60fed")}
          </div>
        </div>
        <div>
          <div className="font-semibold tabular-nums">{formatLeaveUnits(remaining)}</div>
          <div className="text-[10px] text-muted-foreground">
            {tPeople("people.text_79ba5e1b3f")}
          </div>
        </div>
      </div>
      <PreviewAlerts preview={preview} />
      {preview.days.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {preview.days.map((day) => (
            <Badge
              key={day.date}
              variant={day.wasCounted ? "secondary" : "outline"}
              className="text-[10px] font-normal"
            >
              {day.date.slice(5)} · {getOptionLabel(dayTypeEnum.labelMap, day.resolvedDayType)}
              {day.wasCounted ? ` (-${day.deductedUnits})` : " (0)"}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
