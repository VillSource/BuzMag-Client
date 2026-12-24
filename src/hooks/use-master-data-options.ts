import * as React from "react"
import {
  useInfiniteQuery,
  useQuery,
  type QueryClient,
} from "@tanstack/react-query"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  MASTER_DATA_ENUM_FETCHERS,
  MASTER_DATA_ENUM_STALE_TIME,
  MASTER_DATA_LOOKUP_FETCHERS,
  MASTER_DATA_LOOKUP_PAGE_SIZE,
  MASTER_DATA_LOOKUP_STALE_TIME,
  MASTER_DATA_OPTION_GC_TIME,
  getMasterDataEnumQueryKey,
  getMasterDataLookupQueryKey,
  type MasterDataEnumKey,
  type MasterDataLookupFilterMap,
  type MasterDataLookupKey,
} from "@/lib/master-data/master-data-options-config"

export interface UseMasterDataEnumOptionsParams {
  keyword?: string
  enabled?: boolean
}

export function useMasterDataEnumOptions(
  enumKey: MasterDataEnumKey,
  params: UseMasterDataEnumOptionsParams = {}
) {
  const { keyword, enabled = true } = params
  const trimmed = keyword?.trim() || undefined

  const query = useQuery({
    queryKey: getMasterDataEnumQueryKey(enumKey, trimmed),
    queryFn: ({ signal }) =>
      MASTER_DATA_ENUM_FETCHERS[enumKey]({
        query: trimmed ? { keyword: trimmed } : undefined,
        signal,
      }),
    enabled,
    staleTime: MASTER_DATA_ENUM_STALE_TIME,
    gcTime: MASTER_DATA_OPTION_GC_TIME,
  })

  const options = React.useMemo(() => query.data ?? [], [query.data])

  return {
    options,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}

export interface UseMasterDataLookupOptionsParams<
  K extends MasterDataLookupKey,
> {
  keyword?: string
  filters?: MasterDataLookupFilterMap[K]
  pageSize?: number
  enabled?: boolean
  debounceMs?: number
}

function deduplicateOptions(
  pages: Array<{ items?: UnifiedOptionItemDto[] }> | undefined
): UnifiedOptionItemDto[] {
  if (!pages || pages.length === 0) {
    return []
  }
  const seen = new Set<string>()
  const result: UnifiedOptionItemDto[] = []
  for (const page of pages) {
    for (const item of page.items ?? []) {
      if (!seen.has(item.value)) {
        seen.add(item.value)
        result.push(item)
      }
    }
  }
  return result
}

function resolveTotalCount(
  pages: Array<{ totalCount?: number | string }> | undefined
): number | undefined {
  const raw = pages?.[0]?.totalCount
  if (raw === undefined) {
    return undefined
  }
  const num = Number(raw)
  return Number.isFinite(num) ? num : undefined
}

export function useMasterDataLookupInfiniteOptions<
  K extends MasterDataLookupKey,
>(lookupKey: K, params: UseMasterDataLookupOptionsParams<K> = {}) {
  const {
    keyword = "",
    filters,
    pageSize = MASTER_DATA_LOOKUP_PAGE_SIZE,
    enabled = true,
    debounceMs = 250,
  } = params

  const safePageSize = Math.min(Math.max(1, pageSize), 100)
  const debouncedKeyword = useDebouncedValue(keyword.trim(), debounceMs)

  const query = useInfiniteQuery({
    queryKey: getMasterDataLookupQueryKey(lookupKey, {
      keyword: debouncedKeyword,
      filters,
      pageSize: safePageSize,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      MASTER_DATA_LOOKUP_FETCHERS[lookupKey]({
        query: {
          ...filters,
          PageNumber: pageParam,
          PageSize: safePageSize,
          Keyword: debouncedKeyword || undefined,
        } as {
          PageNumber: number
          PageSize: number
          Keyword?: string
        } & MasterDataLookupFilterMap[K],
        signal,
      }),
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasNext) {
        return undefined
      }
      const current = Number(lastPage.pageNumber ?? 1)
      return Number.isFinite(current) ? current + 1 : undefined
    },
    enabled,
    staleTime: MASTER_DATA_LOOKUP_STALE_TIME,
    gcTime: MASTER_DATA_OPTION_GC_TIME,
  })

  const options = React.useMemo(
    () => deduplicateOptions(query.data?.pages),
    [query.data?.pages]
  )

  return {
    options,
    totalCount: resolveTotalCount(query.data?.pages),
    hasNextPage: Boolean(query.hasNextPage),
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}

export function invalidateMasterDataLookupCache(
  queryClient: QueryClient,
  lookupKey?: MasterDataLookupKey
) {
  if (lookupKey) {
    return queryClient.invalidateQueries({
      queryKey: ["master-data", "lookup", lookupKey],
    })
  }
  return queryClient.invalidateQueries({
    queryKey: ["master-data", "lookup"],
  })
}
