import { useQueryClient } from "@tanstack/react-query"
import { useSeedMasterDataDefaults } from "@/api/generated/hooks/masterData/useSeedMasterDataDefaults"
import { invalidateMasterDataLookupCache } from "@/hooks/use-master-data-options"
import {
  formatSeedSummary,
  notifyMasterDataError,
  notifyMasterDataSuccess,
} from "@/lib/master-data/master-data-parsers"
import {
  masterDataErrorTitle,
  masterDataFallback,
  masterDataSuccess,
} from "@/lib/master-data/master-data-toast"

function isMasterDataQueryKey(queryKey: readonly unknown[]): boolean {
  const head = queryKey[0]
  if (!head || typeof head !== "object" || !("url" in head)) {
    return false
  }
  const url = (head as { url?: unknown }).url
  return typeof url === "string" && url.startsWith("/api/v1/master-data")
}

export function useMasterDataSeed() {
  const queryClient = useQueryClient()

  return useSeedMasterDataDefaults({
    mutation: {
      onSuccess: (result) => {
        notifyMasterDataSuccess(
          masterDataSuccess("seeded", "masterDataDefaults"),
          formatSeedSummary(result)
        )
        void queryClient.invalidateQueries({
          predicate: (q) => isMasterDataQueryKey(q.queryKey),
        })
        void invalidateMasterDataLookupCache(queryClient)
      },
      onError: (err) => {
        notifyMasterDataError(
          masterDataErrorTitle("seed"),
          err,
          masterDataFallback("seed", "masterDataDefaults")
        )
      },
    },
  })
}
