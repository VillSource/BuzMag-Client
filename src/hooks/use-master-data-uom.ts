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
          notifyMasterDataSuccess("Unit of measure created")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Create failed", err, "Failed to create UoM."),
      },
    }),
    update: useUpdateUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Unit of measure updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Update failed", err, "Failed to update UoM."),
      },
    }),
    remove: useDeleteUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Unit of measure deleted")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Delete failed", err, "Failed to delete UoM."),
      },
    }),
    activate: useActivateUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Unit of measure activated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to activate UoM."),
      },
    }),
    deactivate: useDeactivateUnitOfMeasure({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Unit of measure deactivated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to deactivate UoM."),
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
          notifyMasterDataSuccess("UoM conversion created")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Create failed", err, "Failed to create conversion."),
      },
    }),
    update: useUpdateUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("UoM conversion updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Update failed", err, "Failed to update conversion."),
      },
    }),
    remove: useDeleteUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("UoM conversion deleted")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Delete failed", err, "Failed to delete conversion."),
      },
    }),
    activate: useActivateUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("UoM conversion activated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to activate conversion."),
      },
    }),
    deactivate: useDeactivateUomConversion({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("UoM conversion deactivated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to deactivate conversion."),
      },
    }),
  }
}
