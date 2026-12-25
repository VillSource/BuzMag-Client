import { useSearchTimeZones } from "@/api/generated/hooks/masterData/useSearchTimeZones"
import { parseMasterDataPage } from "@/lib/master-data/master-data-parsers"

export interface TimeZonesQueryParams {
  pageNumber: number
  pageSize?: number
  keyword?: string
  countryCode?: string | null
  supportsDaylightSaving?: boolean
  baseUtcOffsetMinutes?: number | string
  isActive?: boolean
}

export function useTimeZonesQuery(params: TimeZonesQueryParams) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchTimeZones(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        CountryCode: params.countryCode || undefined,
        SupportsDaylightSaving: params.supportsDaylightSaving,
        BaseUtcOffsetMinutes: params.baseUtcOffsetMinutes,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 5 * 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}
