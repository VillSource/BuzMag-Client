import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import {
  RosterHeaderActions,
  RosterOverlays,
  type DayModalState,
} from "@/components/people/time-attendance/roster-workspace-parts"
import { TeamRosterMatrixView } from "@/components/people/time-attendance/team-roster-matrix-view"
import { WorkerScheduleCalendarView } from "@/components/people/time-attendance/worker-schedule-calendar-view"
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

function resolveWorkerId(picked: string | null, options: Array<{ value: string }>): string | null {
  return picked ?? options[0]?.value ?? null
}

function RosterViewContent({
  viewMode,
  selectedEmployeeId,
  workerOptions,
  shiftsById,
  onEmployeeChange,
  onAddAssignment,
  onEditAssignment,
  onDeleteAssignment,
  onSelectDay,
}: Readonly<{
  viewMode: "calendar" | "matrix"
  selectedEmployeeId: string | null
  workerOptions: UnifiedOptionItemDto[]
  shiftsById: Map<string, ShiftDefinitionDto>
  onEmployeeChange: (id: string | null) => void
  onAddAssignment: () => void
  onEditAssignment: (a: EmployeeScheduleAssignmentDto) => void
  onDeleteAssignment: (a: EmployeeScheduleAssignmentDto) => void
  onSelectDay: (state: DayModalState) => void
}>) {
  if (viewMode === "matrix") {
    return (
      <TeamRosterMatrixView
        workerOptions={workerOptions}
        shiftsById={shiftsById}
        onSelectCell={(empId, empName, workDate, roster) =>
          onSelectDay({ employeeId: empId, employeeName: empName, workDate, roster })
        }
      />
    )
  }

  return (
    <WorkerScheduleCalendarView
      employeeId={selectedEmployeeId}
      workerOptions={workerOptions}
      shiftsById={shiftsById}
      onEmployeeChange={onEmployeeChange}
      onAddAssignment={onAddAssignment}
      onEditAssignment={onEditAssignment}
      onDeleteAssignment={onDeleteAssignment}
      onSelectDay={(
        empId: string,
        workDate: string,
        resolved?: EffectiveDayScheduleDto,
        roster?: ShiftRosterEntryDto
      ) =>
        onSelectDay({
          employeeId: empId,
          employeeName: workerOptions.find((w) => w.value === empId)?.label,
          workDate,
          resolved,
          roster,
        })
      }
    />
  )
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
      <RosterViewContent
        viewMode={viewMode}
        selectedEmployeeId={selectedEmployeeId}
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
        onSelectDay={setDayModal}
      />
      <RosterOverlays
        selectedEmployeeId={selectedEmployeeId}
        assignmentOpen={assignmentOpen}
        editingAssignment={editingAssignment}
        deleteAssignment={deleteAssignment}
        dayModal={dayModal}
        bulkOpen={bulkOpen}
        bulkDefaultEmployee={bulkDefaultEmployee}
        monthRange={monthRange}
        workerOptions={workerOptions}
        templates={templatesQuery.paged.items}
        shifts={shiftsQuery.paged.items}
        mutations={mutations}
        onAssignmentOpenChange={setAssignmentOpen}
        onCloseDayModal={() => setDayModal(null)}
        onBulkOpenChange={setBulkOpen}
        onCloseDeleteAssignment={() => setDeleteAssignment(null)}
      />
    </div>
  )
}
