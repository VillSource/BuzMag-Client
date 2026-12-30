import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"
import {
  formatHolidayDisplayDate,
  getHolidayTypeClassName,
} from "@/lib/master-data/holiday-calendar-helpers"

export function HolidayEntriesList({
  entries,
  holidayTypeLabels,
  onEdit,
  onRemove,
}: Readonly<{
  entries: HolidayEntryDto[]
  holidayTypeLabels: Record<string, string>
  onEdit: (entry: HolidayEntryDto) => void
  onRemove: (entry: HolidayEntryDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (entries.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k9004aa9d34", {
          defaultValue:
            "No holidays configured for this year yet. Add a holiday or clone from another year.",
        })}
      </div>
    )
  }
  return (
    <div className="divide-y rounded-lg border">
      {entries.map((entry) => (
        <div
          key={entry.refId}
          className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-muted/40"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-muted-foreground">
                {formatHolidayDisplayDate(entry.holidayDate)}
              </span>
              <Badge
                variant="outline"
                className={cn("h-5 text-[10px]", getHolidayTypeClassName(entry.holidayType))}
              >
                {getOptionLabel(holidayTypeLabels, entry.holidayType)}
              </Badge>
              <Badge variant="secondary" className="h-5 text-[10px]">
                {entry.isPaidByDefault
                  ? _adminOrgT("adminConsole.values.paid")
                  : _adminOrgT("adminConsole.values.unpaid")}
              </Badge>
            </div>
            <div className="truncate text-sm font-medium">{entry.name}</div>
            {(entry.internationalName || entry.substituteForDate) && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {entry.internationalName && <span>{entry.internationalName}</span>}
                {entry.substituteForDate && (
                  <span>
                    ·{" "}
                    {_adminOrgT("adminUi.masterData.holidayCalendars.entries.substituteFor", {
                      date: formatHolidayDisplayDate(entry.substituteForDate),
                    })}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => onEdit(entry)}>
              <PencilIcon className="size-3.5" />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => onRemove(entry)}>
              <Trash2Icon className="size-3.5 text-destructive" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

export function DetailToolbar({
  year,
  count,
  viewMode,
  onYearChange,
  onViewModeChange,
  onOpenCloneYear,
  onAddHoliday,
}: Readonly<{
  year: number
  count: number
  viewMode: "list" | "grid"
  onYearChange: (y: number) => void
  onViewModeChange: (v: "list" | "grid") => void
  onOpenCloneYear: () => void
  onAddHoliday: (date?: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/20 px-5 py-2.5">
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onYearChange(year - 1)}
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        <span className="min-w-16 text-center text-sm font-semibold tabular-nums">{year}</span>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onYearChange(year + 1)}
        >
          <ChevronRightIcon className="size-4" />
        </Button>
        <Badge variant="secondary" className="ml-2 tabular-nums">
          {_adminOrgT("adminUi.masterData.holidayCalendars.entries.count", { count })}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-md border bg-background p-0.5">
          <Button
            type="button"
            size="xs"
            variant={viewMode === "list" ? "secondary" : "ghost"}
            onClick={() => onViewModeChange("list")}
          >
            <ListIcon className="size-3.5" />
            {_adminOrgT("adminConsole.text.ka1fffaaafb", { defaultValue: "List" })}
          </Button>
          <Button
            type="button"
            size="xs"
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            onClick={() => onViewModeChange("grid")}
          >
            <CalendarDaysIcon className="size-3.5" />
            {_adminOrgT("adminConsole.text.k276641d637", { defaultValue: "Year Grid" })}
          </Button>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={onOpenCloneYear}>
          <CopyIcon />
          {_adminOrgT("adminConsole.text.k9bde98d151", { defaultValue: "Clone Year" })}
        </Button>
        <Button type="button" size="sm" onClick={() => onAddHoliday(`${year}-01-01`)}>
          <PlusIcon />
          {_adminOrgT("adminConsole.text.k4436e909a9", { defaultValue: "Add Holiday" })}
        </Button>
      </div>
    </div>
  )
}
