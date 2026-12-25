import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import type { MasterDataLookupFilterMap } from "@/lib/master-data/master-data-options-config"

interface BaseTimeZoneSelectProps {
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  title?: string
  disabled?: boolean
  clearable?: boolean
  className?: string
  ariaLabel?: string
  selectedLabels?: Record<string, string>
  filters?: MasterDataLookupFilterMap["timeZones"]
  pageSize?: number
  enabled?: boolean
}

export type TimeZoneSelectProps = BaseTimeZoneSelectProps &
  (
    | {
        multiple?: false
        value: string | null | undefined
        onChange: (value: string | null, item?: UnifiedOptionItemDto) => void
      }
    | {
        multiple: true
        value: string[]
        onChange: (values: string[], items: UnifiedOptionItemDto[]) => void
        maxVisibleTags?: number
      }
  )

export function TimeZoneSelect({
  placeholder = "Select time zone…",
  searchPlaceholder = "Search IANA ID, name, or UTC offset…",
  emptyMessage = "No matching time zones found.",
  title = "Select Time Zone",
  filters,
  ...rest
}: TimeZoneSelectProps) {
  return (
    <MasterDataLookupSelect
      {...rest}
      lookupKey="timeZones"
      filters={filters ?? { IsActive: true }}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={emptyMessage}
      title={title}
    />
  )
}
