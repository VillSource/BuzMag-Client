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
  onTriggerLifecycle: (
    item: WorkRelationshipDetailDto,
    kind: WorkerLifecycleKind
  ) => void
}

function WorkerActionButtons({
  item,
  onEditTerms,
  onTriggerLifecycle,
}: Readonly<{
  item: WorkRelationshipDetailDto
  onEditTerms: (item: WorkRelationshipDetailDto) => void
  onTriggerLifecycle: (
    item: WorkRelationshipDetailDto,
    kind: WorkerLifecycleKind
  ) => void
}>) {
  const navigate = useNavigate()
  const actions = getWorkerLifecycleActions(
    item.currentStatus,
    Boolean(item.probationEndDate)
  )

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => onEditTerms(item)}>
        <PencilIcon />
        Edit terms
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
        Person profile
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
        Transactions
      </Button>
    </div>
  )
}

function WorkerStatusPeriodsList({
  periods,
}: Readonly<{
  periods: WorkRelationshipPeriodDto[]
}>) {
  if (periods.length === 0) {
    return null
  }
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Status Periods ({periods.length})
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
              {period.effectiveTo ? formatPeopleDate(period.effectiveTo) : "Present"}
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
  onTriggerLifecycle: (
    item: WorkRelationshipDetailDto,
    kind: WorkerLifecycleKind
  ) => void
}>) {
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <WorkerActionButtons
          item={item}
          onEditTerms={onEditTerms}
          onTriggerLifecycle={onTriggerLifecycle}
        />

        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow label="Worker code" value={<span className="font-mono">{item.workerCode}</span>} />
          <OrgDetailRow label="Person" value={`${item.fullName} (${item.internationalFullName})`} />
          <OrgDetailRow label="Work email" value={item.primaryWorkEmail} />
          <OrgDetailRow label="Worker type" value={item.workerType} />
          <OrgDetailRow label="Engagement category" value={item.engagementCategory} />
          <OrgDetailRow label="Current status" value={<WorkerStatusBadge status={item.currentStatus} />} />
          <OrgDetailRow label="Primary relationship" value={item.isPrimaryRelationship ? "Yes" : "No"} />
          <OrgDetailRow label="Original hire date" value={formatPeopleDate(item.originalHireDate)} />
          <OrgDetailRow label="Current hire date" value={formatPeopleDate(item.hireDate)} />
          <OrgDetailRow label="Probation end date" value={formatPeopleDate(item.probationEndDate)} />
          <OrgDetailRow label="Expected end date" value={formatPeopleDate(item.expectedEndDate)} />
          <OrgDetailRow
            label="Notice period"
            value={item.noticePeriodDays === null ? "—" : `${item.noticePeriodDays} days`}
          />
          {item.terminationDate && (
            <OrgDetailRow
              label="Termination"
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
  const { item, isLoading, isError, onRetry } = props
  if (isLoading) {
    return <OrgDetailSkeleton tabs={3} rows={9} />
  }
  if (isError || !item) {
    return (
      <OrgErrorState
        title="Could not load work relationship"
        description="Verify your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="positions">Positions</TabsTrigger>
          <TabsTrigger value="costing">Costing</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="leave">Leave</TabsTrigger>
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
