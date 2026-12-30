import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import {
  OrgDeleteDialog,
  OrgPagination,
} from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { ScheduleTemplateFormModal } from "@/components/people/time-attendance/schedule-template-form-modal"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useWorkScheduleTemplateDetailQuery,
  useWorkScheduleTemplateMutations,
  useWorkScheduleTemplatesQuery,
} from "@/hooks/use-people-schedules"
import { useShiftDefinitionsQuery } from "@/hooks/use-people-shifts"
import {
  getOptionLabel,
  useHolidayBehaviorOptions,
  useScheduleModeOptions,
} from "@/hooks/use-time-attendance-options"
import {
  PatternPanelBody,
  TemplatesListViewport,
  TemplatesToolbar,
} from "@/components/people/time-attendance/schedule-templates-tab-parts"

function ScheduleTemplateOverlays({
  inspectId,
  detailQuery,
  scheduleModeLabels,
  shifts,
  formOpen,
  editing,
  deleteTarget,
  mutations,
  onCloseInspect,
  onFormOpenChange,
  onCloseDelete,
}: Readonly<{
  inspectId: string | null
  detailQuery: ReturnType<typeof useWorkScheduleTemplateDetailQuery>
  scheduleModeLabels: Record<string, string>
  shifts: ReturnType<typeof useShiftDefinitionsQuery>["paged"]["items"]
  formOpen: boolean
  editing: WorkScheduleTemplateSummaryDto | null
  deleteTarget: WorkScheduleTemplateSummaryDto | null
  mutations: ReturnType<typeof useWorkScheduleTemplateMutations>
  onCloseInspect: () => void
  onFormOpenChange: (open: boolean) => void
  onCloseDelete: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <OrgResponsivePanel
        open={Boolean(inspectId)}
        onOpenChange={(open) => !open && onCloseInspect()}
        title={
          detailQuery.data?.name ?? tPeople("peopleUi.shiftsSchedules.schedules.patternPanelTitle")
        }
        description={
          detailQuery.data
            ? `${detailQuery.data.code} · ${getOptionLabel(scheduleModeLabels, detailQuery.data.scheduleMode)}`
            : undefined
        }
        desktopMaxWidthClass="sm:max-w-xl"
      >
        <ScrollArea className="min-h-0 flex-1">
          <div className="p-4">
            <PatternPanelBody
              detailQuery={detailQuery}
              shifts={shifts}
              isSaving={mutations.isSavingPattern}
              onSave={mutations.replacePatternDays}
            />
          </div>
        </ScrollArea>
      </OrgResponsivePanel>
      <ScheduleTemplateFormModal
        open={formOpen}
        template={editing}
        isPending={mutations.isSaving}
        onOpenChange={onFormOpenChange}
        onCreate={mutations.createTemplate}
        onUpdate={mutations.updateTemplate}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={tPeople("people.text_63a1641537")}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description={tPeople("people.text_4fcc0b44e3")}
        isPending={mutations.isDeleting}
        onOpenChange={(n) => !n && onCloseDelete()}
        onConfirm={async () => {
          if (!deleteTarget) return
          await mutations.deleteTemplate(deleteTarget.refId)
          onCloseDelete()
        }}
      />
    </>
  )
}

export function ScheduleTemplatesTab() {
  const { t: tPeople } = useTranslation()

  const [pageNumber, setPageNumber] = React.useState(1)
  const [keyword, setKeyword] = React.useState("")
  const [scheduleModeFilter, setScheduleModeFilter] = React.useState<string | null>(null)
  const [statusFilter, setStatusFilter] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<WorkScheduleTemplateSummaryDto | null>(null)
  const [inspectId, setInspectId] = React.useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<WorkScheduleTemplateSummaryDto | null>(
    null
  )

  const scheduleModes = useScheduleModeOptions()
  const holidayBehaviors = useHolidayBehaviorOptions()
  const query = useWorkScheduleTemplatesQuery({
    pageNumber,
    pageSize: 20,
    keyword: useDebouncedValue(keyword, 250),
    scheduleMode: scheduleModeFilter,
    isActive: statusFilter === null ? undefined : statusFilter === "active",
  })
  const detailQuery = useWorkScheduleTemplateDetailQuery(inspectId)
  const shiftsQuery = useShiftDefinitionsQuery({ isActive: true, pageSize: 100 })
  const mutations = useWorkScheduleTemplateMutations()
  const paged = query.paged
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const toggleTpl = (tpl: WorkScheduleTemplateSummaryDto) => {
    if (tpl.isActive) {
      void mutations.deactivateTemplate(tpl.refId)
    } else {
      void mutations.activateTemplate(tpl.refId)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <TemplatesToolbar
        keyword={keyword}
        onKeywordChange={(value) => {
          setKeyword(value)
          setPageNumber(1)
        }}
        scheduleMode={scheduleModeFilter}
        onScheduleModeChange={(value) => {
          setScheduleModeFilter(value)
          setPageNumber(1)
        }}
        status={statusFilter}
        onStatusChange={(value) => {
          setStatusFilter(value)
          setPageNumber(1)
        }}
        scheduleModeOptions={scheduleModes.selectOptions}
        onCreate={openCreate}
      />
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">
          <TemplatesListViewport
            query={query}
            scheduleModeLabels={scheduleModes.labelMap}
            holidayBehaviorLabels={holidayBehaviors.labelMap}
            onCreate={openCreate}
            onInspect={setInspectId}
            onEdit={(tpl) => {
              setEditing(tpl)
              setFormOpen(true)
            }}
            onToggle={toggleTpl}
            onDelete={setDeleteTarget}
          />
        </div>
      </ScrollArea>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel={tPeople("people.text_7981a4e7e9")}
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={setPageNumber}
      />
      <ScheduleTemplateOverlays
        inspectId={inspectId}
        detailQuery={detailQuery}
        scheduleModeLabels={scheduleModes.labelMap}
        shifts={shiftsQuery.paged.items}
        formOpen={formOpen}
        editing={editing}
        deleteTarget={deleteTarget}
        mutations={mutations}
        onCloseInspect={() => setInspectId(null)}
        onFormOpenChange={setFormOpen}
        onCloseDelete={() => setDeleteTarget(null)}
      />
    </div>
  )
}
