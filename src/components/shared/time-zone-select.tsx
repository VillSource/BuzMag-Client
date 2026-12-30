import { useTranslation } from "react-i18next"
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
  placeholder,
  searchPlaceholder,
  emptyMessage,
  title,
  filters,
  ...rest
}: TimeZoneSelectProps) {
  const { t } = useTranslation()
  return (
    <MasterDataLookupSelect
      {...rest}
      lookupKey="timeZones"
      filters={filters ?? { IsActive: true }}
      placeholder={placeholder ?? t("sharedUi.timeZoneSelect.placeholder")}
      searchPlaceholder={searchPlaceholder ?? t("sharedUi.timeZoneSelect.searchPlaceholder")}
      emptyMessage={emptyMessage ?? t("sharedUi.timeZoneSelect.empty")}
      title={title ?? t("sharedUi.timeZoneSelect.title")}
    />
  )
}
