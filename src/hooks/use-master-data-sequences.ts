import { useQueryClient } from "@tanstack/react-query"
import { useActivateNumberSequenceRule } from "@/api/generated/hooks/masterData/useActivateNumberSequenceRule"
import { useCreateNumberSequenceRule } from "@/api/generated/hooks/masterData/useCreateNumberSequenceRule"
import { useDeactivateNumberSequenceRule } from "@/api/generated/hooks/masterData/useDeactivateNumberSequenceRule"
import { useDeleteNumberSequenceRule } from "@/api/generated/hooks/masterData/useDeleteNumberSequenceRule"
import { useGetDocumentTypes } from "@/api/generated/hooks/masterData/useGetDocumentTypes"
import {
  getNumberSequenceCountersQueryKey,
  useGetNumberSequenceCounters,
} from "@/api/generated/hooks/masterData/useGetNumberSequenceCounters"
import { usePreviewNumberSequence } from "@/api/generated/hooks/masterData/usePreviewNumberSequence"
import {
  searchNumberSequenceRulesQueryKey,
  useSearchNumberSequenceRules,
} from "@/api/generated/hooks/masterData/useSearchNumberSequenceRules"
import { useSeedNumberSequenceCounter } from "@/api/generated/hooks/masterData/useSeedNumberSequenceCounter"
import { useUpdateNumberSequenceRule } from "@/api/generated/hooks/masterData/useUpdateNumberSequenceRule"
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

export function useNumberSequenceRulesQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  documentTypeCode?: string | null
  resetPolicy?: string | null
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchNumberSequenceRules(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        DocumentTypeCode: params.documentTypeCode || undefined,
        ResetPolicy: params.resetPolicy || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useNumberSequenceCountersQuery(code: string | null) {
  return useGetNumberSequenceCounters(
    { path: { code: code ?? "" } },
    { query: { enabled: Boolean(code), staleTime: 30 * 1000 } }
  )
}

export function useMasterDataDocumentTypesQuery(params: { keyword?: string; moduleName?: string }) {
  return useGetDocumentTypes(
    {
      query: {
        keyword: params.keyword?.trim() || undefined,
        moduleName: params.moduleName?.trim() || undefined,
      },
    },
    { query: { staleTime: 5 * 60 * 1000 } }
  )
}

export function useNumberSequenceMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: searchNumberSequenceRulesQueryKey(),
    })
    void invalidateMasterDataLookupCache(queryClient, "numberSequences")
    void invalidateMasterDataLookupCache(queryClient, "documentTypes")
  }

  return {
    create: useCreateNumberSequenceRule({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("created", "sequenceRule"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "sequenceRule")
          ),
      },
    }),
    update: useUpdateNumberSequenceRule({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "sequenceRule"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "sequenceRule")
          ),
      },
    }),
    remove: useDeleteNumberSequenceRule({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "sequenceRule"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "sequenceRule")
          ),
      },
    }),
    activate: useActivateNumberSequenceRule({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "sequenceRule"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("activate", "sequenceRule")
          ),
      },
    }),
    deactivate: useDeactivateNumberSequenceRule({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "sequenceRule"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("deactivate", "sequenceRule")
          ),
      },
    }),
    seedCounter: useSeedNumberSequenceCounter({
      mutation: {
        onSuccess: (_data, vars) => {
          notifyMasterDataSuccess(masterDataSuccess("seeded", "sequenceCounter"))
          void queryClient.invalidateQueries({
            queryKey: getNumberSequenceCountersQueryKey({ path: { code: vars.path.code } }),
          })
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("seed"),
            err,
            masterDataFallback("seedCounter", "sequenceCounter")
          ),
      },
    }),
    preview: usePreviewNumberSequence({
      mutation: {
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("preview"),
            err,
            masterDataFallback("preview", "sequenceRule")
          ),
      },
    }),
  }
}
