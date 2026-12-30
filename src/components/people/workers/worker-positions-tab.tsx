import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import {
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  PencilIcon,
  PlusIcon,
  XCircleIcon,
} from "lucide-react"
import type { PositionAssignmentDto } from "@/api/generated/types/PositionAssignmentDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import {
  WorkerAssignSeatModal,
  WorkerTransferPrimaryModal,
} from "@/components/people/workers/worker-position-assign-modals"
import {
  WorkerEditAssignmentModal,
  WorkerEndAssignmentModal,
} from "@/components/people/workers/worker-position-edit-modals"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  usePeoplePositionAssignmentMutations,
  usePeopleWorkerPositionsQuery,
} from "@/hooks/use-people-assignments-costing"
import { formatPeopleDate, toSafeNumber } from "@/lib/people/people-api-parsers"

function SeatAssignmentRow({
  seat,
  onOpenSeat,
  onEdit,
  onEnd,
}: Readonly<{
  seat: PositionAssignmentDto
  onOpenSeat: (positionRefId: string) => void
  onEdit: (seat: PositionAssignmentDto) => void
  onEnd: (seat: PositionAssignmentDto) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="font-mono text-[11px]">
            {seat.positionCode}
          </Badge>
          <span className="truncate text-sm font-medium">{seat.positionTitle}</span>
          <Badge
            variant={seat.isEffectiveAtEvaluatedTime ? "default" : "secondary"}
            className="text-[11px]"
          >
            {seat.assignmentType}
          </Badge>
          {seat.isPrimary && (
            <Badge variant="outline" className="text-[11px]">
              {tPeople("people.text_a9a96ec019")}
            </Badge>
          )}
          <Badge variant="secondary" className="tabular-nums text-[11px]">
            {tPeople("peopleUi.workers.positions.fteBadge", {
              percent: toSafeNumber(seat.ftePercentage),
            })}
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatPeopleDate(seat.effectiveFrom)} →{" "}
          {seat.effectiveTo
            ? formatPeopleDate(seat.effectiveTo)
            : tPeople("people.conditional.open")}
          {seat.reason ? ` · ${seat.reason}` : ""}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button size="sm" variant="ghost" onClick={() => onOpenSeat(seat.positionRefId)}>
          {tPeople("people.text_b90b325aef")}
          <ArrowUpRightIcon className="size-3.5" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={tPeople("people.text_4325d29837")}
          onClick={() => onEdit(seat)}
        >
          <PencilIcon />
        </Button>
        {!seat.effectiveTo && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={tPeople("people.text_b6a1583f65")}
            onClick={() => onEnd(seat)}
          >
            <XCircleIcon className="text-destructive" />
          </Button>
        )}
      </div>
    </div>
  )
}

function WorkerPositionsSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Skeleton className="h-3.5 w-32" />
        <div className="flex gap-1.5">
          <Skeleton className="h-8 w-32 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>
      <div className="divide-y rounded-lg border">
        {["p1", "p2", "p3"].map((key) => (
          <div
            key={key}
            className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3 w-48 max-w-full" />
            </div>
            <div className="flex items-center gap-1">
              <Skeleton className="h-8 w-16 rounded-md" />
              <Skeleton className="size-8 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function WorkerPositionsTab({
  workRelationshipRefId,
  legalEntityRefId,
}: Readonly<{
  workRelationshipRefId: string
  legalEntityRefId: string
}>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const query = usePeopleWorkerPositionsQuery(workRelationshipRefId, false)
  const mutations = usePeoplePositionAssignmentMutations(workRelationshipRefId)

  const [assignOpen, setAssignOpen] = React.useState(false)
  const [transferOpen, setTransferOpen] = React.useState(false)
  const [editTarget, setEditTarget] = React.useState<PositionAssignmentDto | null>(null)
  const [endTarget, setEndTarget] = React.useState<PositionAssignmentDto | null>(null)

  if (query.isLoading) {
    return <WorkerPositionsSkeleton />
  }

  if (query.isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_0a2a9b6d94")}
        description={tPeople("people.text_ac31f0361d")}
        onRetry={() => void query.refetch()}
      />
    )
  }

  const items = query.data ?? []

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {tPeople("people.text_9f051fdcac")}
            {items.length})
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={() => setTransferOpen(true)}>
              <ArrowLeftRightIcon />
              {tPeople("people.text_a57e4c05e3")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAssignOpen(true)}>
              <PlusIcon />
              {tPeople("people.text_a3c630e8e0")}
            </Button>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
            {tPeople("people.text_ef8ccebeeb")}
          </p>
        ) : (
          <div className="divide-y rounded-lg border">
            {items.map((seat) => (
              <SeatAssignmentRow
                key={seat.referenceId}
                seat={seat}
                onOpenSeat={(id) =>
                  void navigate({ to: "/organization/positions/$refId", params: { refId: id } })
                }
                onEdit={setEditTarget}
                onEnd={setEndTarget}
              />
            ))}
          </div>
        )}
      </div>

      <WorkerAssignSeatModal
        open={assignOpen}
        workRelationshipRefId={workRelationshipRefId}
        legalEntityRefId={legalEntityRefId}
        isPending={mutations.isAssigning}
        onOpenChange={setAssignOpen}
        onAssign={mutations.assignPosition}
      />
      <WorkerTransferPrimaryModal
        open={transferOpen}
        workRelationshipRefId={workRelationshipRefId}
        legalEntityRefId={legalEntityRefId}
        isPending={mutations.isTransferring}
        onOpenChange={setTransferOpen}
        onTransfer={mutations.transferPrimary}
      />
      <WorkerEditAssignmentModal
        open={Boolean(editTarget)}
        assignment={editTarget}
        isPending={mutations.isUpdatingAssignment}
        onOpenChange={(n) => !n && setEditTarget(null)}
        onSave={mutations.updateAssignment}
      />
      <WorkerEndAssignmentModal
        open={Boolean(endTarget)}
        assignment={endTarget}
        isPending={mutations.isEndingAssignment}
        onOpenChange={(n) => !n && setEndTarget(null)}
        onEnd={mutations.endAssignment}
      />
    </ScrollArea>
  )
}
