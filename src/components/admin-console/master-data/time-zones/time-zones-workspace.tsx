import * as React from "react"
import { ClockIcon } from "lucide-react"
import type { TimeZoneDto } from "@/api/generated/types/TimeZoneDto"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import {
  TimeZoneDetailPanel,
  TimeZoneMobileList,
  TimeZonesTable,
} from "@/components/admin-console/master-data/time-zones/time-zones-views"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useTimeZonesQuery } from "@/hooks/use-master-data-time-zones"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

const DST_FILTER_ITEMS = {
  all: "All DST",
  dst: "Supports DST",
  fixed: "Fixed offset",
}

function parseDstFilter(value: string): boolean | undefined {
  if (value === "dst") {
    return true
  }
  if (value === "fixed") {
    return false
  }
  return undefined
}

function TimeZonesToolbar({
  search,
  countryCode,
  dstFilter,
  status,
  onSearchChange,
  onCountryChange,
  onDstChange,
  onStatusChange,
}: Readonly<{
  search: string
  countryCode: string | null
  dstFilter: string
  status: string
  onSearchChange: (v: string) => void
  onCountryChange: (v: string | null) => void
  onDstChange: (v: string) => void
  onStatusChange: (v: string) => void
}>) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={search}
        placeholder="Search IANA ID, name, or offset…"
        onChange={onSearchChange}
      />
      <MasterDataLookupSelect
        lookupKey="countries"
        value={countryCode}
        onChange={onCountryChange}
        placeholder="All countries"
        title="Filter by Country"
        className="w-44"
      />
      <Select
        value={dstFilter}
        items={DST_FILTER_ITEMS}
        onValueChange={(v) => onDstChange(v ?? "all")}
      >
        <SelectTrigger className="w-32" aria-label="DST filter">
          <SelectValue placeholder="All DST" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(DST_FILTER_ITEMS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <MasterDataStatusFilter value={status} onChange={onStatusChange} />
      <div className="ml-auto md:hidden">
        <SeedDefaultsButton compact />
      </div>
    </div>
  )
}

export function TimeZonesWorkspace() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [countryCode, setCountryCode] = React.useState<string | null>(null)
  const [dstFilter, setDstFilter] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<TimeZoneDto | null>(null)
  const keyword = useDebouncedValue(search, 250)

  const query = useTimeZonesQuery({
    pageNumber: page,
    keyword,
    countryCode,
    supportsDaylightSaving: parseDstFilter(dstFilter),
    isActive: parseActiveFilter(status),
  })

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title="Time Zones"
        description="View canonical IANA time zones, UTC offsets, and daylight saving metadata."
        action={<SeedDefaultsButton />}
      />

      <TimeZonesToolbar
        search={search}
        countryCode={countryCode}
        dstFilter={dstFilter}
        status={status}
        onSearchChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        onCountryChange={(v) => {
          setCountryCode(v)
          setPage(1)
        }}
        onDstChange={(v) => {
          setDstFilter(v)
          setPage(1)
        }}
        onStatusChange={(v) => {
          setStatus(v)
          setPage(1)
        }}
      />

      <MasterDataListViewport
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={query.items.length === 0}
        errorTitle="Failed to load time zones"
        errorDescription="Could not fetch canonical IANA time zones. Please try again."
        onRetry={() => void query.refetch()}
        emptyIcon={<ClockIcon />}
        emptyTitle="No time zones found"
        emptyDescription="Try adjusting your search or filters."
        mobileContent={<TimeZoneMobileList items={query.items} onSelect={setSelected} />}
        desktopContent={<TimeZonesTable items={query.items} onSelect={setSelected} />}
      />

      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="time zones"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <TimeZoneDetailPanel selected={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
