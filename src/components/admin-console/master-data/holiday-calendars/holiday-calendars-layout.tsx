import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { PlusIcon } from "lucide-react"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import { HolidayCalendarListPane } from "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-list-pane"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { AdminSearchBar } from "@/components/admin-console/shared/admin-search-bar"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { useHolidayCalendarsList } from "@/hooks/use-master-data-holiday-calendars"

export function HolidayCalendarDirectory(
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
        itemLabel={_adminOrgT("adminUi.masterData.holidayCalendars.paginationLabel")}
        onPageChange={props.onPageChange}
      />
    </div>
  )
}

export function DetailContainer({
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (!isMobile) {
    return <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
  }
  return (
    <AdminResponsivePanel
      open={open && Boolean(calendar)}
      onOpenChange={onOpenChange}
      title={
        calendar?.name ?? _adminOrgT("adminUi.masterData.holidayCalendars.detail.fallbackTitle")
      }
      description={calendar?.code}
    >
      {children}
    </AdminResponsivePanel>
  )
}
