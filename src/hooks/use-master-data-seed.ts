import { useQueryClient } from "@tanstack/react-query"
import { useSeedMasterDataDefaults } from "@/api/generated/hooks/masterData/useSeedMasterDataDefaults"
import { invalidateMasterDataLookupCache } from "@/hooks/use-master-data-options"
import {
  formatSeedSummary,
  notifyMasterDataError,
  notifyMasterDataSuccess,
} from "@/lib/master-data/master-data-parsers"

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
          "Master data defaults seeded",
          formatSeedSummary(result)
        )
        void queryClient.invalidateQueries({
          predicate: (q) => isMasterDataQueryKey(q.queryKey),
        })
        void invalidateMasterDataLookupCache(queryClient)
      },
      onError: (err) => {
        notifyMasterDataError(
          "Seed failed",
          err,
          "Failed to seed default master data."
        )
      },
    },
  })
}
