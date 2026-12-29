import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { HolidayCalendarDetailPane } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-detail-pane"
import { HolidayCalendarListPane } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-list-pane"
import { HolidayCalendarsOverlays } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendars-overlays"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { AdminSearchBar } from "@/components/admin-console/shared/admin-search-bar"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useHolidayCalendarMutations,
  useHolidayCalendarsList,
  useHolidayEntriesByYear,
} from "@/hooks/use-master-data-holiday-calendars"
import { useIsMobile } from "@/hooks/use-mobile"

function HolidayCalendarDirectory(
  props: Readonly<{
    keyword: string
    countryCode: string | null
    statusFilter: string
    list: ReturnType<typeof useHolidayCalendarsList>
    activeCalendarId: string | null
    onKeywordChange: (v: string) => void
    onCountryChange: (v: string | null) => void
    onStatusChange: (v: string) => void
    onPageChange: (p: number) => void
    onCreate: () => void
    onSelect: (cal: HolidayCalendarSummaryDto) => void
    onEdit: (cal: HolidayCalendarSummaryDto) => void
    onToggleActive: (cal: HolidayCalendarSummaryDto) => void
    onDelete: (cal: HolidayCalendarSummaryDto) => void
  }>
) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex w-full shrink-0 flex-col border-r md:w-84 lg:w-96">
      <div className="flex flex-col gap-2 border-b p-3">
        <AdminSearchBar
          value={props.keyword}
          onChange={props.onKeywordChange}
          placeholder={_adminOrgT("adminConsole.text.k493f4461fa", {
            defaultValue: "Search calendars...",
          })}
          mobileAction={
            <Button size="sm" onClick={props.onCreate}>
              <PlusIcon />
              {_adminOrgT("adminConsole.text.k6403f2b7eb", { defaultValue: "New" })}
            </Button>
          }
        />
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <MasterDataLookupSelect
              lookupKey="countries"
              value={props.countryCode}
              onChange={props.onCountryChange}
              placeholder={_adminOrgT("adminConsole.text.kb5fccc286f", {
                defaultValue: "All countries",
              })}
              clearable
            />
          </div>
          <MasterDataStatusFilter value={props.statusFilter} onChange={props.onStatusChange} />
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <HolidayCalendarListPane
          items={props.list.items}
          selectedId={props.activeCalendarId}
          isLoading={props.list.isLoading}
          onSelect={props.onSelect}
          onEdit={props.onEdit}
          onToggleActive={props.onToggleActive}
          onDelete={props.onDelete}
        />
      </ScrollArea>
      <AdminPagination
        pageNumber={props.list.meta.pageNumber}
        totalPages={props.list.meta.totalPages}
        totalCount={props.list.meta.totalCount}
        hasPrevious={props.list.meta.hasPrevious}
        hasNext={props.list.meta.hasNext}
        itemLabel="calendars"
        onPageChange={props.onPageChange}
      />
    </div>
  )
}

function resolveStatusBoolean(statusFilter: string): boolean | undefined {
  if (statusFilter === "active") return true
  if (statusFilter === "inactive") return false
  return undefined
}

function DetailContainer({
  isMobile,
  open,
  calendar,
  onOpenChange,
  children,
}: Readonly<{
  isMobile: boolean
  open: boolean
  calendar: HolidayCalendarSummaryDto | null
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}>) {
  if (!isMobile) {
    return <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
  }
  return (
    <AdminResponsivePanel
      open={open && Boolean(calendar)}
      onOpenChange={onOpenChange}
      title={calendar?.name ?? "Holiday Calendar"}
      description={calendar?.code}
    >
      {children}
    </AdminResponsivePanel>
  )
}

export function HolidayCalendarsWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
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

  const openCreate = () => setFormState({ open: true, cal: null })
  const openEdit = (cal: HolidayCalendarSummaryDto) => setFormState({ open: true, cal })
  const toggleCal = (cal: HolidayCalendarSummaryDto) => {
    const fn = cal.isActive ? mutations.deactivate : mutations.activate
    void fn.mutateAsync({ path: { refId: cal.refId } })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.kbafd7efe43", { defaultValue: "Holiday Calendars" })}
        description={_adminOrgT("adminConsole.text.k925d510637", {
          defaultValue: "Manage country and company holiday calendars and yearly schedules",
        })}
        count={list.meta.totalCount}
        action={
          <Button size="sm" onClick={openCreate}>
            <PlusIcon />
            {_adminOrgT("adminConsole.text.kfe0b9a9de6", { defaultValue: "New Calendar" })}
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <HolidayCalendarDirectory
          keyword={keyword}
          countryCode={countryCode}
          statusFilter={statusFilter}
          list={list}
          activeCalendarId={activeCalendarId}
          onKeywordChange={(v) => {
            setKeyword(v)
            setPageNumber(1)
          }}
          onCountryChange={(v) => {
            setCountryCode(v)
            setPageNumber(1)
          }}
          onStatusChange={(v) => {
            setStatusFilter(v)
            setPageNumber(1)
          }}
          onPageChange={setPageNumber}
          onCreate={openCreate}
          onSelect={(cal) => {
            setSelectedId(cal.refId)
            setMobileDetailOpen(isMobile)
          }}
          onEdit={openEdit}
          onToggleActive={toggleCal}
          onDelete={setDeleteCalTarget}
        />
        <DetailContainer
          isMobile={isMobile}
          open={mobileDetailOpen}
          calendar={selectedCalendar}
          onOpenChange={setMobileDetailOpen}
        >
          <HolidayCalendarDetailPane
            calendar={selectedCalendar}
            description={selectedCalendar?.description}
            year={year}
            entries={entriesQuery.data ?? []}
            isLoadingEntries={entriesQuery.isLoading}
            onYearChange={setYear}
            onEditCalendar={openEdit}
            onAddHoliday={(defaultDate) => setEntryModal({ open: true, entry: null, defaultDate })}
            onEditHoliday={(entry) => setEntryModal({ open: true, entry })}
            onRemoveHoliday={setDeleteEntryTarget}
            onOpenCloneYear={() => setCloneOpen(true)}
          />
        </DetailContainer>
      </div>
      <HolidayCalendarsOverlays
        selectedCalendar={selectedCalendar}
        activeCalendarId={activeCalendarId}
        year={year}
        formOpen={formState.open}
        editingCal={formState.cal}
        deleteCalTarget={deleteCalTarget}
        entryModalOpen={entryModal.open}
        editingEntry={entryModal.entry}
        defaultEntryDate={entryModal.defaultDate}
        deleteEntryTarget={deleteEntryTarget}
        cloneOpen={cloneOpen}
        mutations={mutations}
        onFormOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
        onClearDeleteCal={() => setDeleteCalTarget(null)}
        onEntryModalOpenChange={(open) => setEntryModal((s) => ({ ...s, open }))}
        onClearDeleteEntry={() => setDeleteEntryTarget(null)}
        onCloneOpenChange={setCloneOpen}
      />
    </div>
  )
}
