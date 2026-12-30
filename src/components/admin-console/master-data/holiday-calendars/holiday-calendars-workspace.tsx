import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { HolidayCalendarDetailPane } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-detail-pane"
import {
  DetailContainer,
  HolidayCalendarDirectory,
} from "@/components/admin-console/master-data/holiday-calendars/holiday-calendars-layout"
import { HolidayCalendarsOverlays } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendars-overlays"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useHolidayCalendarMutations,
  useHolidayCalendarsList,
  useHolidayEntriesByYear,
} from "@/hooks/use-master-data-holiday-calendars"
import { useIsMobile } from "@/hooks/use-mobile"

function resolveStatusBoolean(statusFilter: string): boolean | undefined {
  if (statusFilter === "active") return true
  if (statusFilter === "inactive") return false
  return undefined
}

function useHolidayCalendarsWorkspaceState() {
  const [pageNumber, setPageNumber] = React.useState(1)
  const [keyword, setKeyword] = React.useState("")
  const [countryCode, setCountryCode] = React.useState<string | null>(null)
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [mobileDetailOpen, setMobileDetailOpen] = React.useState(false)
  const [year, setYear] = React.useState(() => new Date().getFullYear())
  const [formState, setFormState] = React.useState<{
    open: boolean
    cal: HolidayCalendarSummaryDto | null
  }>({ open: false, cal: null })
  const [deleteCalTarget, setDeleteCalTarget] = React.useState<HolidayCalendarSummaryDto | null>(
    null
  )
  const [entryModal, setEntryModal] = React.useState<{
    open: boolean
    entry: HolidayEntryDto | null
    defaultDate?: string
  }>({ open: false, entry: null })
  const [deleteEntryTarget, setDeleteEntryTarget] = React.useState<HolidayEntryDto | null>(null)
  const [cloneOpen, setCloneOpen] = React.useState(false)

  const list = useHolidayCalendarsList({
    pageNumber,
    pageSize: 20,
    keyword: useDebouncedValue(keyword, 250),
    countryCode,
    isActive: resolveStatusBoolean(statusFilter),
  })
  const selectedCalendar = list.items.find((c) => c.refId === selectedId) ?? list.items[0] ?? null
  const activeCalendarId = selectedCalendar?.refId ?? null
  const entriesQuery = useHolidayEntriesByYear(activeCalendarId, year)
  const mutations = useHolidayCalendarMutations()

  return {
    pageNumber,
    setPageNumber,
    keyword,
    setKeyword,
    countryCode,
    setCountryCode,
    statusFilter,
    setStatusFilter,
    setSelectedId,
    mobileDetailOpen,
    setMobileDetailOpen,
    year,
    setYear,
    formState,
    setFormState,
    deleteCalTarget,
    setDeleteCalTarget,
    entryModal,
    setEntryModal,
    deleteEntryTarget,
    setDeleteEntryTarget,
    cloneOpen,
    setCloneOpen,
    list,
    selectedCalendar,
    activeCalendarId,
    entriesQuery,
    mutations,
  }
}

export function HolidayCalendarsWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  const s = useHolidayCalendarsWorkspaceState()

  const openCreate = () => s.setFormState({ open: true, cal: null })
  const openEdit = (cal: HolidayCalendarSummaryDto) => s.setFormState({ open: true, cal })
  const toggleCal = (cal: HolidayCalendarSummaryDto) => {
    const fn = cal.isActive ? s.mutations.deactivate : s.mutations.activate
    void fn.mutateAsync({ path: { refId: cal.refId } })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.kbafd7efe43", { defaultValue: "Holiday Calendars" })}
        description={_adminOrgT("adminConsole.text.k925d510637", {
          defaultValue: "Manage country and company holiday calendars and yearly schedules",
        })}
        count={s.list.meta.totalCount}
        action={
          <Button size="sm" onClick={openCreate}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.kfe0b9a9de6", { defaultValue: "New Calendar" })}
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <HolidayCalendarDirectory
          keyword={s.keyword}
          countryCode={s.countryCode}
          statusFilter={s.statusFilter}
          list={s.list}
          activeCalendarId={s.activeCalendarId}
          onKeywordChange={(v) => {
            s.setKeyword(v)
            s.setPageNumber(1)
          }}
          onCountryChange={(v) => {
            s.setCountryCode(v)
            s.setPageNumber(1)
          }}
          onStatusChange={(v) => {
            s.setStatusFilter(v)
            s.setPageNumber(1)
          }}
          onPageChange={s.setPageNumber}
          onCreate={openCreate}
          onSelect={(cal) => {
            s.setSelectedId(cal.refId)
            s.setMobileDetailOpen(isMobile)
          }}
          onEdit={openEdit}
          onToggleActive={toggleCal}
          onDelete={s.setDeleteCalTarget}
        />
        <DetailContainer
          isMobile={isMobile}
          open={s.mobileDetailOpen}
          calendar={s.selectedCalendar}
          onOpenChange={s.setMobileDetailOpen}
        >
          <HolidayCalendarDetailPane
            calendar={s.selectedCalendar}
            description={s.selectedCalendar?.description}
            year={s.year}
            entries={s.entriesQuery.data ?? []}
            isLoadingEntries={s.entriesQuery.isLoading}
            onYearChange={s.setYear}
            onEditCalendar={openEdit}
            onAddHoliday={(defaultDate) =>
              s.setEntryModal({ open: true, entry: null, defaultDate })
            }
            onEditHoliday={(entry) => s.setEntryModal({ open: true, entry })}
            onRemoveHoliday={s.setDeleteEntryTarget}
            onOpenCloneYear={() => s.setCloneOpen(true)}
          />
        </DetailContainer>
      </div>
      <HolidayCalendarsOverlays
        selectedCalendar={s.selectedCalendar}
        activeCalendarId={s.activeCalendarId}
        year={s.year}
        formOpen={s.formState.open}
        editingCal={s.formState.cal}
        deleteCalTarget={s.deleteCalTarget}
        entryModalOpen={s.entryModal.open}
        editingEntry={s.entryModal.entry}
        defaultEntryDate={s.entryModal.defaultDate}
        deleteEntryTarget={s.deleteEntryTarget}
        cloneOpen={s.cloneOpen}
        mutations={s.mutations}
        onFormOpenChange={(open) => s.setFormState((prev) => ({ ...prev, open }))}
        onClearDeleteCal={() => s.setDeleteCalTarget(null)}
        onEntryModalOpenChange={(open) => s.setEntryModal((prev) => ({ ...prev, open }))}
        onClearDeleteEntry={() => s.setDeleteEntryTarget(null)}
        onCloneOpenChange={s.setCloneOpen}
      />
    </div>
  )
}
