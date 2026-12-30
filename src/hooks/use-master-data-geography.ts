import { useQueryClient } from "@tanstack/react-query"
import { useActivateRegion } from "@/api/generated/hooks/masterData/useActivateRegion"
import { useCreateRegion } from "@/api/generated/hooks/masterData/useCreateRegion"
import { useDeactivateRegion } from "@/api/generated/hooks/masterData/useDeactivateRegion"
import { useDeleteRegion } from "@/api/generated/hooks/masterData/useDeleteRegion"
import { useSearchCountries } from "@/api/generated/hooks/masterData/useSearchCountries"
import { useSearchLanguages } from "@/api/generated/hooks/masterData/useSearchLanguages"
import {
  searchRegionsQueryKey,
  useSearchRegions,
} from "@/api/generated/hooks/masterData/useSearchRegions"
import { useUpdateRegion } from "@/api/generated/hooks/masterData/useUpdateRegion"
import { invalidateMasterDataLookupCache } from "@/hooks/use-master-data-options"
import {
  notifyMasterDataError,
  notifyMasterDataSuccess,
  parseMasterDataPage,
} from "@/lib/master-data/master-data-parsers"
import {
  masterDataErrorTitle,
  masterDataFallback,
  masterDataSuccess,
} from "@/lib/master-data/master-data-toast"

export function useCountriesQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchCountries(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 5 * 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useLanguagesQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  isActive?: boolean
  isRightToLeft?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchLanguages(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        IsActive: params.isActive,
        IsRightToLeft: params.isRightToLeft,
      },
    },
    { query: { staleTime: 5 * 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useRegionsQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  countryCode?: string | null
  regionType?: string | null
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchRegions(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        CountryCode: params.countryCode || undefined,
        RegionType: params.regionType || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useRegionMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: searchRegionsQueryKey() })
    void invalidateMasterDataLookupCache(queryClient, "regions")
  }

  return {
    create: useCreateRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("created", "region"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "region")
          ),
      },
    }),
    update: useUpdateRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "region"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "region")
          ),
      },
    }),
    remove: useDeleteRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "region"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "region")
          ),
      },
    }),
    activate: useActivateRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "region"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("activate"),
            err,
            masterDataFallback("activate", "region")
          ),
      },
    }),
    deactivate: useDeactivateRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "region"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("deactivate"),
            err,
            masterDataFallback("deactivate", "region")
          ),
      },
    }),
  }
}
