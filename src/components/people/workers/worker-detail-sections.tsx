import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { useNavigate } from "@tanstack/react-router"
import { ActivityIcon, PencilIcon, UserIcon } from "lucide-react"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import type { WorkRelationshipPeriodDto } from "@/api/generated/types/WorkRelationshipPeriodDto"
import { WorkerStatusBadge } from "@/components/people/shared/people-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  formatPeopleDate,
  getWorkerLifecycleActions,
  type WorkerLifecycleKind,
} from "@/lib/people/people-api-parsers"

export function WorkerActionButtons({
  item,
  onEditTerms,
  onTriggerLifecycle,
}: Readonly<{
  item: WorkRelationshipDetailDto
  onEditTerms: (item: WorkRelationshipDetailDto) => void
  onTriggerLifecycle: (item: WorkRelationshipDetailDto, kind: WorkerLifecycleKind) => void
}>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const actions = getWorkerLifecycleActions(item.currentStatus, Boolean(item.probationEndDate))

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => onEditTerms(item)}>
        <PencilIcon />
        {tPeople("people.text_be01d17fd1")}
      </Button>
      {actions.map((act) => (
        <Button
          key={act.kind}
          size="sm"
          variant={act.destructive ? "destructive" : "outline"}
          onClick={() => onTriggerLifecycle(item, act.kind)}
        >
          {act.label}
        </Button>
      ))}
      <Button
        size="sm"
        variant="ghost"
        onClick={() =>
          void navigate({
            to: "/people/persons/$refId",
            params: { refId: item.personRefId },
          })
        }
      >
        <UserIcon />
        {tPeople("people.text_f43ab2df80")}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() =>
          void navigate({
            to: "/people/transactions",
            search: { workRelationshipRefId: item.referenceId },
          })
        }
      >
        <ActivityIcon />
        {tPeople("people.text_1e3281a962")}
      </Button>
    </div>
  )
}

export function WorkerStatusPeriodsList({
  periods,
}: Readonly<{
  periods: WorkRelationshipPeriodDto[]
}>) {
  const { t: tPeople } = useTranslation()

  if (periods.length === 0) {
    return null
  }
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {tPeople("people.text_b1824dcc96")}
        {periods.length})
      </h3>
      <div className="divide-y rounded-lg border">
        {periods.map((period) => (
          <div
            key={period.referenceId}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
          >
            <div className="flex items-center gap-2">
              <WorkerStatusBadge status={period.status} />
              <Badge variant="secondary" className="text-[11px]">
                {period.engagementCategory}
              </Badge>
            </div>
            <span className="text-xs text-muted-foreground">
              {formatPeopleDate(period.effectiveFrom)} →{" "}
              {period.effectiveTo
                ? formatPeopleDate(period.effectiveTo)
                : tPeople("people.conditional.present")}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
