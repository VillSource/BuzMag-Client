import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { useNavigate } from "@tanstack/react-router"
import { ActivityIcon, ArrowUpRightIcon, BriefcaseIcon, PlusIcon } from "lucide-react"
import type { ResolvedHumanApproverDto } from "@/api/generated/types/ResolvedHumanApproverDto"
import type { WorkerDirectoryDto } from "@/api/generated/types/WorkerDirectoryDto"
import type { WorkRelationshipSummaryDto } from "@/api/generated/types/WorkRelationshipSummaryDto"
import { WorkerStatusBadge } from "@/components/people/shared/people-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { usePeoplePersonReportingQueries } from "@/hooks/use-people-reporting"
import { usePeoplePersonWorkersQuery } from "@/hooks/use-people-workers"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"
import { formatPeopleDate } from "@/lib/people/people-api-parsers"

function RelationshipsList({
  items,
  isLoading,
  onOpenWorker,
}: Readonly<{
  items: WorkRelationshipSummaryDto[]
  isLoading: boolean
  onOpenWorker: (refId: string) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return (
      <div className="divide-y rounded-lg border">
        {["wr1", "wr2"].map((key) => (
          <div key={key} className="flex items-center justify-between gap-2 px-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-48 max-w-full" />
            </div>
            <Skeleton className="h-8 w-16 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    )
  }
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-3">
        <p className="text-xs text-muted-foreground">{tPeople("people.text_bebb529a32")}</p>
      </div>
    )
  }
  return (
    <div className="divide-y rounded-lg border">
      {items.map((wr) => (
        <div key={wr.referenceId} className="flex items-center justify-between gap-2 px-3 py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px]">
                {wr.workerCode}
              </Badge>
              <WorkerStatusBadge status={wr.currentStatus} />
              <Badge variant="secondary" className="text-[11px]">
                {wr.workerType}
              </Badge>
              {wr.isPrimaryRelationship && (
                <Badge variant="outline" className="text-[11px]">
                  {tPeople("people.text_a9a96ec019")}
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {wr.primaryPositionTitle
                ? `${wr.primaryPositionCode} — ${wr.primaryPositionTitle}`
                : tPeople("peopleUi.persons.workforce.noPrimarySeat")}{" "}
              {tPeople("people.text_13f57cf8d6")} {formatPeopleDate(wr.hireDate)}
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => onOpenWorker(wr.referenceId)}>
            {tPeople("people.text_cf9b77061f")}
            <ArrowUpRightIcon className="size-3.5" />
          </Button>
        </div>
      ))}
    </div>
  )
}

function EffectiveManagerCard({
  manager,
  isLoading,
  onOpenPerson,
}: Readonly<{
  manager: ResolvedHumanApproverDto | undefined
  isLoading: boolean
  onOpenPerson: (personRefId: string) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="h-3 w-48 max-w-full" />
        </div>
        <Skeleton className="h-8 w-16 shrink-0 rounded-md" />
      </div>
    )
  }
  if (!manager) {
    return (
      <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
        {tPeople("people.text_8efd2709e4")}
      </p>
    )
  }
  const primaryWorker = manager.primaryApproverWorker
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border p-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <BriefcaseIcon className="size-3.5 text-muted-foreground" />
          <span className="text-sm font-medium">
            {primaryWorker?.fullName ?? manager.effectiveApproverPosition.title}
          </span>
          {manager.isDelegated && (
            <Badge variant="outline" className="text-[11px]">
              {tPeople("people.text_904470db59")}
            </Badge>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {manager.effectiveApproverPosition.code} — {manager.effectiveApproverPosition.title} (
          {manager.resolutionSource})
        </p>
      </div>
      {primaryWorker && (
        <Button size="sm" variant="ghost" onClick={() => onOpenPerson(primaryWorker.personRefId)}>
          {tPeople("people.text_ff4fc0276e")}
        </Button>
      )}
    </div>
  )
}

function DirectReportsList({
  items,
  isLoading,
  onOpenPerson,
}: Readonly<{
  items: WorkerDirectoryDto[]
  isLoading: boolean
  onOpenPerson: (personRefId: string) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="h-3 w-48 max-w-full" />
        </div>
        <Skeleton className="h-8 w-16 shrink-0 rounded-md" />
      </div>
    )
  }
  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
        {tPeople("people.text_d680203bcc")}
      </p>
    )
  }
  return (
    <div className="divide-y rounded-lg border">
      {items.map((dr) => (
        <div
          key={dr.workRelationshipRefId}
          className="flex items-center justify-between gap-2 px-3 py-2.5"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-medium">{dr.fullName}</span>
              <Badge variant="outline" className="font-mono text-[11px]">
                {dr.workerCode}
              </Badge>
              <WorkerStatusBadge status={dr.status} />
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {dr.primarySeat
                ? `${dr.primarySeat.positionCode} — ${dr.primarySeat.positionTitle}`
                : dr.primaryWorkEmail}
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => onOpenPerson(dr.personRefId)}>
            {tPeople("people.text_cf9b77061f")}
          </Button>
        </div>
      ))}
    </div>
  )
}

export function PersonWorkforceTab({ personRefId }: Readonly<{ personRefId: string }>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const workersQuery = usePeoplePersonWorkersQuery(personRefId)
  const reporting = usePeoplePersonReportingQueries(personRefId, activeLegalEntityRefId)
  const relationships = workersQuery.data ?? []

  const openPerson = (id: string) =>
    void navigate({ to: "/people/persons/$refId", params: { refId: id } })

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-4">
        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {tPeople("people.text_596555cffa")}
              {relationships.length})
            </h3>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  void navigate({ to: "/people/transactions", search: { personRefId } })
                }
              >
                <ActivityIcon />
                {tPeople("people.text_1e3281a962")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void navigate({ to: "/people/workers", search: { hirePersonRefId: personRefId } })
                }
              >
                <PlusIcon />
                {tPeople("people.text_f5846afb2e")}
              </Button>
            </div>
          </div>
          <RelationshipsList
            items={relationships}
            isLoading={workersQuery.isLoading}
            onOpenWorker={(id) =>
              void navigate({ to: "/people/workers/$refId", params: { refId: id } })
            }
          />
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {tPeople("people.text_93bf080704")}
          </h3>
          <EffectiveManagerCard
            manager={reporting.effectiveManager}
            isLoading={reporting.isLoadingManager}
            onOpenPerson={openPerson}
          />
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {tPeople("people.text_a72c612fa2")}
            {reporting.directReports.length})
          </h3>
          <DirectReportsList
            items={reporting.directReports}
            isLoading={reporting.isLoadingDirectReports}
            onOpenPerson={openPerson}
          />
        </section>
      </div>
    </ScrollArea>
  )
}
