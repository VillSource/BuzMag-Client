import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CostAllocationScheduleDto } from "@/api/generated/types/CostAllocationScheduleDto"
import type { EndCostScheduleBody } from "@/api/generated/types/EndCostScheduleBody"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  fromDateInputValue,
  normalizeNullableText,
  todayDateInputValue,
} from "@/lib/people/people-api-parsers"

export function WorkerEndCostModal({
  open,
  schedule,
  isPending,
  onOpenChange,
  onEnd,
}: Readonly<{
  open: boolean
  schedule: CostAllocationScheduleDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onEnd: (scheduleRefId: string, body: EndCostScheduleBody) => Promise<unknown>
}>) {
  if (!open || !schedule) {
    return null
  }
  return (
    <EndCostInner
      key={schedule.referenceId}
      schedule={schedule}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onEnd={onEnd}
    />
  )
}

function EndCostInner({
  schedule,
  isPending,
  onOpenChange,
  onEnd,
}: Readonly<{
  schedule: CostAllocationScheduleDto
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onEnd: (scheduleRefId: string, body: EndCostScheduleBody) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const [effTo, setEffTo] = React.useState(todayDateInputValue)
  const [reason, setReason] = React.useState("")

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effToUtc = fromDateInputValue(effTo)
    if (!effToUtc || isPending) {
      return
    }
    try {
      await onEnd(schedule.referenceId, {
        effectiveToUtc: effToUtc,
        reason: normalizeNullableText(reason),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title={tPeople("people.text_5a32b44e6b")}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button
            type="submit"
            form="end-cost-form"
            variant="destructive"
            disabled={!effTo || isPending}
          >
            {isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_5ccfbf0c42")}
          </Button>
        </>
      }
    >
      <form
        id="end-cost-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_d8cdb11c07")}</Label>
          <PeopleDatePicker value={effTo} onChange={setEffTo} clearable={false} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_f219cc0614")}</Label>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
