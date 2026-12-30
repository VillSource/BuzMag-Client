import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CalendarIcon, Grid3x3Icon, SendIcon } from "lucide-react"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { EmployeeAssignmentModal } from "@/components/people/time-attendance/employee-assignment-modal"
import { RosterBulkPublishModal } from "@/components/people/time-attendance/roster-bulk-publish-modal"
import { RosterDayModal } from "@/components/people/time-attendance/roster-day-modal"
import { TeamRosterMatrixView } from "@/components/people/time-attendance/team-roster-matrix-view"
import { WorkerScheduleCalendarView } from "@/components/people/time-attendance/worker-schedule-calendar-view"
import { Button } from "@/components/ui/button"
import { useIsMobile } from "@/hooks/use-mobile"
import { usePeopleWorkerOptions } from "@/hooks/use-people-lookups"
import { useRosterMutations } from "@/hooks/use-people-roster"
import { useWorkScheduleTemplatesQuery } from "@/hooks/use-people-schedules"
import { useShiftDefinitionsQuery } from "@/hooks/use-people-shifts"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"
import { getMonthRange, resolveWorkerApiId } from "@/lib/people/time-attendance-helpers"

export interface RosterWorkspaceProps {
  initialEmployeeId?: string
}

interface DayModalState {
  employeeId: string
  employeeName?: string
  workDate: string
  resolved?: EffectiveDayScheduleDto
  roster?: ShiftRosterEntryDto
}

function RosterHeaderActions({
  viewMode,
  onViewModeChange,
  onOpenBulk,
}: Readonly<{
  viewMode: "calendar" | "matrix"
  onViewModeChange: (m: "calendar" | "matrix") => void
  onOpenBulk: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center rounded-md border bg-background p-0.5">
        <Button
          type="button"
          size="xs"
          variant={viewMode === "calendar" ? "secondary" : "ghost"}
          onClick={() => onViewModeChange("calendar")}
        >
          <CalendarIcon className="size-3.5" />
          {tPeople("people.text_3e1dac7e73")}
        </Button>
        <Button
          type="button"
          size="xs"
          variant={viewMode === "matrix" ? "secondary" : "ghost"}
          onClick={() => onViewModeChange("matrix")}
        >
          <Grid3x3Icon className="size-3.5" />
          {tPeople("people.text_3162998381")}
        </Button>
      </div>
      <Button size="sm" onClick={onOpenBulk}>
        <SendIcon />
        {tPeople("people.text_5e7750398d")}
      </Button>
    </div>
  )
}

function resolveWorkerId(picked: string | null, options: Array<{ value: string }>): string | null {
  return picked ?? options[0]?.value ?? null
}

export function RosterWorkspace({ initialEmployeeId }: Readonly<RosterWorkspaceProps>) {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const [viewMode, setViewMode] = React.useState<"calendar" | "matrix">("calendar")
  const [pickedEmployeeId, setPickedEmployeeId] = React.useState<string | null>(
    initialEmployeeId ?? null
  )
  const [monthRange] = React.useState(() => {
    const d = new Date()
    return getMonthRange(d.getFullYear(), d.getMonth())
  })
  const [assignmentOpen, setAssignmentOpen] = React.useState(false)
  const [editingAssignment, setEditingAssignment] =
    React.useState<EmployeeScheduleAssignmentDto | null>(null)
  const [deleteAssignment, setDeleteAssignment] =
    React.useState<EmployeeScheduleAssignmentDto | null>(null)
  const [dayModal, setDayModal] = React.useState<DayModalState | null>(null)
  const [bulkOpen, setBulkOpen] = React.useState(false)

  const workersQuery = usePeopleWorkerOptions({ legalEntityRefId: activeLegalEntityRefId })
  const workerOptions = React.useMemo(
    () => workersQuery.options.map((w) => ({ ...w, value: resolveWorkerApiId(w) })),
    [workersQuery.options]
  )
  const shiftsQuery = useShiftDefinitionsQuery({ isActive: true, pageSize: 100 })
  const templatesQuery = useWorkScheduleTemplatesQuery({ isActive: true, pageSize: 100 })
  const mutations = useRosterMutations()

  const selectedEmployeeId = resolveWorkerId(pickedEmployeeId, workerOptions)
  const shiftsById = React.useMemo(
    () => new Map(shiftsQuery.paged.items.map((s) => [s.refId, s])),
    [shiftsQuery.paged.items]
  )
  const bulkDefaultEmployee = viewMode === "calendar" ? selectedEmployeeId : null
  const deleteTargetName =
    deleteAssignment?.workScheduleTemplateName ||
    tPeople("peopleUi.roster.assignments.fallbackTargetName")

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={tPeople("people.text_d4b4020a63")}
        description={tPeople("people.text_1fc4843953")}
        action={
          <RosterHeaderActions
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onOpenBulk={() => setBulkOpen(true)}
          />
        }
      />
      {isMobile && (
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <RosterHeaderActions
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onOpenBulk={() => setBulkOpen(true)}
          />
        </div>
      )}
      {viewMode === "calendar" ? (
        <WorkerScheduleCalendarView
          employeeId={selectedEmployeeId}
          workerOptions={workerOptions}
          shiftsById={shiftsById}
          onEmployeeChange={setPickedEmployeeId}
          onAddAssignment={() => {
            setEditingAssignment(null)
            setAssignmentOpen(true)
          }}
          onEditAssignment={(a) => {
            setEditingAssignment(a)
            setAssignmentOpen(true)
          }}
          onDeleteAssignment={setDeleteAssignment}
          onSelectDay={(empId, workDate, resolved, roster) =>
            setDayModal({
              employeeId: empId,
              employeeName: workerOptions.find((w) => w.value === empId)?.label,
              workDate,
              resolved,
              roster,
            })
          }
        />
      ) : (
        <TeamRosterMatrixView
          workerOptions={workerOptions}
          shiftsById={shiftsById}
          onSelectCell={(empId, empName, workDate, roster) =>
            setDayModal({ employeeId: empId, employeeName: empName, workDate, roster })
          }
        />
      )}
      {selectedEmployeeId && (
        <EmployeeAssignmentModal
          open={assignmentOpen}
          employeeId={selectedEmployeeId}
          assignment={editingAssignment}
          templates={templatesQuery.paged.items}
          isPending={mutations.isAssigning}
          onOpenChange={setAssignmentOpen}
          onCreate={mutations.assignSchedule}
          onUpdate={mutations.updateAssignment}
        />
      )}
      {dayModal && (
        <RosterDayModal
          open={Boolean(dayModal)}
          employeeId={dayModal.employeeId}
          employeeName={dayModal.employeeName}
          workDate={dayModal.workDate}
          resolvedDay={dayModal.resolved}
          rosterEntry={dayModal.roster}
          shifts={shiftsQuery.paged.items}
          isPending={mutations.isSavingRoster}
          onOpenChange={(o) => !o && setDayModal(null)}
          onUpsert={mutations.upsertRoster}
          onPublish={mutations.publishRoster}
          onDelete={mutations.deleteRoster}
        />
      )}
      <RosterBulkPublishModal
        open={bulkOpen}
        defaultFromDate={monthRange.fromDate}
        defaultToDate={monthRange.toDate}
        defaultEmployeeId={bulkDefaultEmployee}
        workerOptions={workerOptions}
        isPending={mutations.isBulkPublishing}
        onOpenChange={setBulkOpen}
        onBulkPublish={mutations.bulkPublish}
      />
      <OrgDeleteDialog
        open={Boolean(deleteAssignment)}
        title={tPeople("people.text_44050e832d")}
        targetName={deleteTargetName}
        description={tPeople("people.text_4523e5e967")}
        confirmLabel={tPeople("people.text_e963907dac")}
        isPending={mutations.isAssigning}
        onOpenChange={(o) => !o && setDeleteAssignment(null)}
        onConfirm={async () => {
          if (!deleteAssignment) return
          await mutations.deleteAssignment(deleteAssignment.refId)
          setDeleteAssignment(null)
        }}
      />
    </div>
  )
}
