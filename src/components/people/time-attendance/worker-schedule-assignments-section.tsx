import type * as React from "react"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
export function AssignmentsSection({
  items,
  isLoading,
  isError,
  error,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
}: Readonly<{
  items: EmployeeScheduleAssignmentDto[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  onAdd: () => void
  onEdit: (a: EmployeeScheduleAssignmentDto) => void
  onDelete: (a: EmployeeScheduleAssignmentDto) => void
}>) {
  const { t: tPeople } = useTranslation()

  let body: React.ReactNode
  if (isLoading) {
    body = <Skeleton className="h-20 w-full rounded-lg" />
  } else if (isError) {
    body = (
      <OrgErrorState
        title={tPeople("people.text_fdbab3de86")}
        description={formatOrgError(error, tPeople("peopleUi.shared.loadErrorPermissionsRetry"))}
        onRetry={onRetry}
      />
    )
  } else if (items.length === 0) {
    body = (
      <div className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">
        {tPeople("people.text_a3b4bbd1b1")}
      </div>
    )
  } else {
    body = (
      <div className="divide-y rounded-lg border bg-card">
        {items.map((item) => (
          <div
            key={item.refId}
            className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
          >
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {item.workScheduleTemplateCode || "TPL"}
                </span>
                <span className="text-sm font-medium">
                  {item.workScheduleTemplateName ||
                    tPeople("peopleUi.shiftsSchedules.schedules.templateFallback")}
                </span>
                {item.holidayCalendarOverrideRefId && (
                  <Badge variant="secondary" className="text-[10px]">
                    {tPeople("people.text_1032ceaeda")}
                  </Badge>
                )}
              </div>
              <span className="text-xs text-muted-foreground">
                {item.effectiveFrom.slice(0, 10)} →{" "}
                {item.effectiveTo?.slice(0, 10) || tPeople("people.conditional.ongoing")}
                {item.cycleAnchorDate
                  ? ` · ${tPeople("peopleUi.roster.assignments.anchorLabel", { date: item.cycleAnchorDate.slice(0, 10) })}`
                  : ""}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button type="button" size="icon-sm" variant="ghost" onClick={() => onEdit(item)}>
                <PencilIcon className="size-3.5" />
              </Button>
              <Button type="button" size="icon-sm" variant="ghost" onClick={() => onDelete(item)}>
                <Trash2Icon className="size-3.5 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{tPeople("people.text_91d5603015")}</h3>
          <p className="text-xs text-muted-foreground">{tPeople("people.text_58d7104623")}</p>
        </div>
        <Button size="sm" variant="outline" onClick={onAdd}>
          <PlusIcon />
          {tPeople("people.text_3bdc538210")}
        </Button>
      </div>
      {body}
    </section>
  )
}
