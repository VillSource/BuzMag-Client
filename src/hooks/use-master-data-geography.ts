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
          notifyMasterDataSuccess("Region created")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Create failed", err, "Failed to create region."),
      },
    }),
    update: useUpdateRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Region updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Update failed", err, "Failed to update region."),
      },
    }),
    remove: useDeleteRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Region deleted")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Delete failed", err, "Failed to delete region."),
      },
    }),
    activate: useActivateRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Region activated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to activate region."),
      },
    }),
    deactivate: useDeactivateRegion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Region deactivated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to deactivate region."),
      },
    }),
  }
}
