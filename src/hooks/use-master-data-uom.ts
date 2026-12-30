import { useQueryClient } from "@tanstack/react-query"
import { useActivateUnitOfMeasure } from "@/api/generated/hooks/masterData/useActivateUnitOfMeasure"
import { useActivateUomConversion } from "@/api/generated/hooks/masterData/useActivateUomConversion"
import { useCreateUnitOfMeasure } from "@/api/generated/hooks/masterData/useCreateUnitOfMeasure"
import { useCreateUomConversion } from "@/api/generated/hooks/masterData/useCreateUomConversion"
import { useDeactivateUnitOfMeasure } from "@/api/generated/hooks/masterData/useDeactivateUnitOfMeasure"
import { useDeactivateUomConversion } from "@/api/generated/hooks/masterData/useDeactivateUomConversion"
import { useDeleteUnitOfMeasure } from "@/api/generated/hooks/masterData/useDeleteUnitOfMeasure"
import { useDeleteUomConversion } from "@/api/generated/hooks/masterData/useDeleteUomConversion"
import {
  searchUnitsOfMeasureQueryKey,
  useSearchUnitsOfMeasure,
} from "@/api/generated/hooks/masterData/useSearchUnitsOfMeasure"
import {
  searchUomConversionsQueryKey,
  useSearchUomConversions,
} from "@/api/generated/hooks/masterData/useSearchUomConversions"
import { useUpdateUnitOfMeasure } from "@/api/generated/hooks/masterData/useUpdateUnitOfMeasure"
import { useUpdateUomConversion } from "@/api/generated/hooks/masterData/useUpdateUomConversion"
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

export function useUnitsOfMeasureQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  dimension?: string | null
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchUnitsOfMeasure(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        Dimension: params.dimension || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useUnitOfMeasureMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: searchUnitsOfMeasureQueryKey() })
    void invalidateMasterDataLookupCache(queryClient, "unitsOfMeasure")
  }

  return {
    create: useCreateUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("created", "uom"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "uom")
          ),
      },
    }),
    update: useUpdateUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "uom"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "uom")
          ),
      },
    }),
    remove: useDeleteUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "uom"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "uom")
          ),
      },
    }),
    activate: useActivateUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "uom"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("activate", "uom")
          ),
      },
    }),
    deactivate: useDeactivateUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "uom"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("deactivate", "uom")
          ),
      },
    }),
  }
}

export function useUomConversionsQuery(params: {
  pageNumber: number
  pageSize?: number
  fromUomCode?: string | null
  toUomCode?: string | null
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchUomConversions(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        FromUomCode: params.fromUomCode || undefined,
        ToUomCode: params.toUomCode || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useUomConversionMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: searchUomConversionsQueryKey() })
  }

  return {
    create: useCreateUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("created", "conversion"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "conversion")
          ),
      },
    }),
    update: useUpdateUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "conversion"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "conversion")
          ),
      },
    }),
    remove: useDeleteUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "conversion"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "conversion")
          ),
      },
    }),
    activate: useActivateUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "conversion"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("activate", "conversion")
          ),
      },
    }),
    deactivate: useDeactivateUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "conversion"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("deactivate", "conversion")
          ),
      },
    }),
  }
}
