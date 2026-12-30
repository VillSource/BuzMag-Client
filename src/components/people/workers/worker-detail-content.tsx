import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { useNavigate } from "@tanstack/react-router"
import { ActivityIcon, PencilIcon, UserIcon } from "lucide-react"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import type { WorkRelationshipPeriodDto } from "@/api/generated/types/WorkRelationshipPeriodDto"
import {
  OrgDetailRow,
  OrgDetailSkeleton,
  OrgErrorState,
} from "@/components/organization/shared/org-list-primitives"
import { WorkerStatusBadge } from "@/components/people/shared/people-primitives"
import { WorkerCostingTab } from "@/components/people/workers/worker-costing-tab"
import { WorkerLeaveTab } from "@/components/people/workers/worker-leave-tab"
import { WorkerPositionsTab } from "@/components/people/workers/worker-positions-tab"
import { WorkerScheduleTab } from "@/components/people/workers/worker-schedule-tab"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  formatPeopleDate,
  getWorkerLifecycleActions,
  type WorkerLifecycleKind,
} from "@/lib/people/people-api-parsers"

export interface WorkerDetailContentProps {
  item: WorkRelationshipDetailDto | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onEditTerms: (item: WorkRelationshipDetailDto) => void
  onTriggerLifecycle: (item: WorkRelationshipDetailDto, kind: WorkerLifecycleKind) => void
}

function WorkerActionButtons({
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

function WorkerStatusPeriodsList({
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

function WorkerOverviewTab({
  item,
  onEditTerms,
  onTriggerLifecycle,
}: Readonly<{
  item: WorkRelationshipDetailDto
  onEditTerms: (item: WorkRelationshipDetailDto) => void
  onTriggerLifecycle: (item: WorkRelationshipDetailDto, kind: WorkerLifecycleKind) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <WorkerActionButtons
          item={item}
          onEditTerms={onEditTerms}
          onTriggerLifecycle={onTriggerLifecycle}
        />

        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow
            label={tPeople("people.text_45f3515515")}
            value={<span className="font-mono">{item.workerCode}</span>}
          />
          <OrgDetailRow
            label={tPeople("people.text_8c41ae8846")}
            value={`${item.fullName} (${item.internationalFullName})`}
          />
          <OrgDetailRow label={tPeople("people.text_43205764a6")} value={item.primaryWorkEmail} />
          <OrgDetailRow label={tPeople("people.text_a61bff7d3f")} value={item.workerType} />
          <OrgDetailRow label={tPeople("people.text_82bd7e4f2e")} value={item.engagementCategory} />
          <OrgDetailRow
            label={tPeople("people.text_3aa1d93d61")}
            value={<WorkerStatusBadge status={item.currentStatus} />}
          />
          <OrgDetailRow
            label={tPeople("people.text_903f4c16c4")}
            value={
              item.isPrimaryRelationship
                ? tPeople("people.conditional.k5397e0583f")
                : tPeople("people.conditional.k816c52fd2b")
            }
          />
          <OrgDetailRow
            label={tPeople("people.text_dc4b48177d")}
            value={formatPeopleDate(item.originalHireDate)}
          />
          <OrgDetailRow
            label={tPeople("people.text_4ee2b75b8b")}
            value={formatPeopleDate(item.hireDate)}
          />
          <OrgDetailRow
            label={tPeople("people.text_b7cd2333da")}
            value={formatPeopleDate(item.probationEndDate)}
          />
          <OrgDetailRow
            label={tPeople("people.text_1033ced98b")}
            value={formatPeopleDate(item.expectedEndDate)}
          />
          <OrgDetailRow
            label={tPeople("people.text_fc421f518c")}
            value={item.noticePeriodDays === null ? "—" : `${item.noticePeriodDays} days`}
          />
          {item.terminationDate && (
            <OrgDetailRow
              label={tPeople("people.text_2ee8521886")}
              value={`${formatPeopleDate(item.terminationDate)} (${item.terminationCategory ?? "—"})`}
            />
          )}
        </div>

        <WorkerStatusPeriodsList periods={item.statusPeriods} />
      </div>
    </ScrollArea>
  )
}

export function WorkerDetailContent(props: Readonly<WorkerDetailContentProps>) {
  const { t: tPeople } = useTranslation()

  const { item, isLoading, isError, onRetry } = props
  if (isLoading) {
    return <OrgDetailSkeleton tabs={3} rows={9} />
  }
  if (isError || !item) {
    return (
      <OrgErrorState
        title={tPeople("people.text_7b987efe6b")}
        description={tPeople("people.text_04b28b8b42")}
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">{tPeople("people.text_0efc2e6be4")}</TabsTrigger>
          <TabsTrigger value="positions">{tPeople("people.text_cd4683fadf")}</TabsTrigger>
          <TabsTrigger value="costing">{tPeople("people.text_490452e43f")}</TabsTrigger>
          <TabsTrigger value="schedule">{tPeople("people.text_0a8adac9d6")}</TabsTrigger>
          <TabsTrigger value="leave">{tPeople("people.text_7e3520a973")}</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <WorkerOverviewTab
          item={item}
          onEditTerms={props.onEditTerms}
          onTriggerLifecycle={props.onTriggerLifecycle}
        />
      </TabsContent>
      <TabsContent value="positions" className="flex min-h-0 flex-1 flex-col">
        <WorkerPositionsTab
          workRelationshipRefId={item.referenceId}
          legalEntityRefId={item.legalEntityRefId}
        />
      </TabsContent>
      <TabsContent value="costing" className="flex min-h-0 flex-1 flex-col">
        <WorkerCostingTab
          workRelationshipRefId={item.referenceId}
          legalEntityRefId={item.legalEntityRefId}
        />
      </TabsContent>
      <TabsContent value="schedule" className="flex min-h-0 flex-1 flex-col">
        <WorkerScheduleTab workRelationshipRefId={item.referenceId} />
      </TabsContent>
      <TabsContent value="leave" className="flex min-h-0 flex-1 flex-col">
        <WorkerLeaveTab workRelationshipRefId={item.referenceId} />
      </TabsContent>
    </Tabs>
  )
}
