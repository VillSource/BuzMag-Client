import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { CalendarIcon, Grid3x3Icon, SendIcon } from "lucide-react"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { EmployeeAssignmentModal } from "@/components/people/time-attendance/employee-assignment-modal"
import { RosterBulkPublishModal } from "@/components/people/time-attendance/roster-bulk-publish-modal"
import { RosterDayModal } from "@/components/people/time-attendance/roster-day-modal"
import { Button } from "@/components/ui/button"
import type { useRosterMutations } from "@/hooks/use-people-roster"

export interface DayModalState {
  employeeId: string
  employeeName?: string
  workDate: string
  resolved?: EffectiveDayScheduleDto
  roster?: ShiftRosterEntryDto
}

export function RosterHeaderActions({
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

export interface RosterOverlaysProps {
  selectedEmployeeId: string | null
  assignmentOpen: boolean
  editingAssignment: EmployeeScheduleAssignmentDto | null
  deleteAssignment: EmployeeScheduleAssignmentDto | null
  dayModal: DayModalState | null
  bulkOpen: boolean
  bulkDefaultEmployee: string | null
  monthRange: { fromDate: string; toDate: string }
  workerOptions: UnifiedOptionItemDto[]
  templates: WorkScheduleTemplateSummaryDto[]
  shifts: ShiftDefinitionDto[]
  mutations: ReturnType<typeof useRosterMutations>
  onAssignmentOpenChange: (open: boolean) => void
  onCloseDayModal: () => void
  onBulkOpenChange: (open: boolean) => void
  onCloseDeleteAssignment: () => void
}

export function RosterOverlays(props: Readonly<RosterOverlaysProps>) {
  const { t: tPeople } = useTranslation()
  const { mutations, dayModal, deleteAssignment } = props
  const deleteTargetName =
    deleteAssignment?.workScheduleTemplateName ||
    tPeople("peopleUi.roster.assignments.fallbackTargetName")

  return (
    <>
      {props.selectedEmployeeId && (
        <EmployeeAssignmentModal
          open={props.assignmentOpen}
          employeeId={props.selectedEmployeeId}
          assignment={props.editingAssignment}
          templates={props.templates}
          isPending={mutations.isAssigning}
          onOpenChange={props.onAssignmentOpenChange}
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
          shifts={props.shifts}
          isPending={mutations.isSavingRoster}
          onOpenChange={(o) => !o && props.onCloseDayModal()}
          onUpsert={mutations.upsertRoster}
          onPublish={mutations.publishRoster}
          onDelete={mutations.deleteRoster}
        />
      )}
      <RosterBulkPublishModal
        open={props.bulkOpen}
        defaultFromDate={props.monthRange.fromDate}
        defaultToDate={props.monthRange.toDate}
        defaultEmployeeId={props.bulkDefaultEmployee}
        workerOptions={props.workerOptions}
        isPending={mutations.isBulkPublishing}
        onOpenChange={props.onBulkOpenChange}
        onBulkPublish={mutations.bulkPublish}
      />
      <OrgDeleteDialog
        open={Boolean(deleteAssignment)}
        title={tPeople("people.text_44050e832d")}
        targetName={deleteTargetName}
        description={tPeople("people.text_4523e5e967")}
        confirmLabel={tPeople("people.text_e963907dac")}
        isPending={mutations.isAssigning}
        onOpenChange={(o) => !o && props.onCloseDeleteAssignment()}
        onConfirm={async () => {
          if (!deleteAssignment) return
          await mutations.deleteAssignment(deleteAssignment.refId)
          props.onCloseDeleteAssignment()
        }}
      />
    </>
  )
}
