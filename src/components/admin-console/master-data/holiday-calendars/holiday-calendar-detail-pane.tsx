import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CalendarDaysIcon, PencilIcon } from "lucide-react"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import {
  DetailToolbar,
  HolidayEntriesList,
} from "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-detail-sections"
import { HolidayYearGrid } from "@/components/admin-console/master-data/holiday-calendars/holiday-year-grid"
import { MasterDataFlag } from "@/components/shared/master-data-flag"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useMasterDataEnumOptions } from "@/hooks/use-master-data-options"
import { buildOptionLabelLookup } from "@/hooks/use-time-attendance-options"

export interface HolidayCalendarDetailPaneProps {
  calendar: HolidayCalendarSummaryDto | null
  description?: string | null
  year: number
  entries: HolidayEntryDto[]
  isLoadingEntries: boolean
  onYearChange: (year: number) => void
  onEditCalendar: (calendar: HolidayCalendarSummaryDto) => void
  onAddHoliday: (defaultDate?: string) => void
  onEditHoliday: (entry: HolidayEntryDto) => void
  onRemoveHoliday: (entry: HolidayEntryDto) => void
  onOpenCloneYear: () => void
}

export function HolidayCalendarDetailPane(props: Readonly<HolidayCalendarDetailPaneProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { calendar, description, year, entries, isLoadingEntries } = props
  const [viewMode, setViewMode] = React.useState<"list" | "grid">("list")
  const holidayTypesQuery = useMasterDataEnumOptions("holidayTypes")
  const holidayTypeLabels = React.useMemo(
    () => buildOptionLabelLookup(holidayTypesQuery.options),
    [holidayTypesQuery.options]
  )

  if (!calendar) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
        <CalendarDaysIcon className="size-8 text-muted-foreground/60" />
        <p className="text-sm font-medium">
          {_adminOrgT("adminConsole.text.kbbde227920", {
            defaultValue: "Select a holiday calendar",
          })}
        </p>
        <p className="max-w-xs text-xs text-muted-foreground">
          {_adminOrgT("adminConsole.text.kf28a08a7bd", {
            defaultValue:
              "Choose a calendar from the left directory to view and manage its yearly holiday entries.",
          })}
        </p>
      </div>
    )
  }

  let body: React.ReactNode
  if (isLoadingEntries) {
    body = (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d", "e"].map((k) => (
          <Skeleton key={k} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    )
  } else if (viewMode === "list") {
    body = (
      <HolidayEntriesList
        entries={entries}
        holidayTypeLabels={holidayTypeLabels}
        onEdit={props.onEditHoliday}
        onRemove={props.onRemoveHoliday}
      />
    )
  } else {
    body = (
      <HolidayYearGrid
        year={year}
        entries={entries}
        onSelectDate={(iso, existing) =>
          existing ? props.onEditHoliday(existing) : props.onAddHoliday(iso)
        }
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-3.5">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <MasterDataFlag kind="country" code={calendar.countryCode} />
            <span className="font-mono text-xs text-muted-foreground">{calendar.code}</span>
            <h2 className="truncate text-base font-semibold">{calendar.name}</h2>
            <Badge variant={calendar.isActive ? "secondary" : "outline"}>
              {calendar.isActive
                ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {description || calendar.internationalName}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => props.onEditCalendar(calendar)}
        >
          <PencilIcon />
          {_adminOrgT("adminConsole.text.k5301648dcf", { defaultValue: "Edit" })}
        </Button>
      </div>
      <DetailToolbar
        year={year}
        count={entries.length}
        viewMode={viewMode}
        onYearChange={props.onYearChange}
        onViewModeChange={setViewMode}
        onOpenCloneYear={props.onOpenCloneYear}
        onAddHoliday={props.onAddHoliday}
      />
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-5">{body}</div>
      </ScrollArea>
    </div>
  )
}
