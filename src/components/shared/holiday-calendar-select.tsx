import * as React from "react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { MasterDataFlag } from "@/components/shared/master-data-flag"
import { OptionSelect } from "@/components/shared/option-select"
import { useMasterDataLookupInfiniteOptions } from "@/hooks/use-master-data-options"

export interface HolidayCalendarSelectProps {
  value: string | null | undefined
  onChange: (value: string | null, item?: UnifiedOptionItemDto) => void
  placeholder?: string
  title?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
  countryCode?: string
  isSystemTemplate?: boolean
  activeOnly?: boolean
  selectedLabels?: Record<string, string>
}

export function HolidayCalendarSelect({
  value,
  onChange,
  placeholder = "Select holiday calendar...",
  title = "Holiday Calendar",
  disabled,
  clearable = true,
  className,
  countryCode,
  isSystemTemplate,
  activeOnly = true,
  selectedLabels,
}: Readonly<HolidayCalendarSelectProps>) {
  const [search, setSearch] = React.useState("")

  const filters = React.useMemo(
    () => ({
      IsActive: activeOnly ? true : undefined,
      CountryCode: countryCode || undefined,
      IsSystemTemplate: isSystemTemplate,
    }),
    [activeOnly, countryCode, isSystemTemplate]
  )

  const query = useMasterDataLookupInfiniteOptions("holidayCalendars", {
    keyword: search,
    filters,
    pageSize: 30,
  })

  return (
    <OptionSelect
      value={value}
      onChange={onChange}
      options={query.options}
      searchValue={search}
      onSearchChange={setSearch}
      filterLocally={false}
      placeholder={placeholder}
      searchPlaceholder="Search holiday calendars..."
      emptyMessage="No holiday calendars found."
      title={title}
      disabled={disabled}
      clearable={clearable}
      className={className}
      selectedLabels={selectedLabels}
      isLoading={query.isLoading}
      isFetching={query.isFetching}
      isError={query.isError}
      onRetry={() => void query.refetch()}
      hasMore={query.hasNextPage}
      isLoadingMore={query.isFetchingNextPage}
      onLoadMore={() => void query.fetchNextPage()}
      totalCount={query.totalCount}
      renderOptionPrefix={(item) => {
        const meta = item.metadata as Record<string, unknown> | undefined
        const cc =
          typeof meta?.countryCode === "string" ? meta.countryCode : null
        return cc ? <MasterDataFlag kind="country" code={cc} /> : null
      }}
    />
  )
}
