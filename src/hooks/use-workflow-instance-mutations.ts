import * as React from "react"
import i18n from "@/lib/i18n"
import { useQueryClient } from "@tanstack/react-query"
import { getElsaWorkflowsApiEndpointsWorkflowInstancesExportExport1 } from "@/api/generated/clients/elsa/getElsaWorkflowsApiEndpointsWorkflowInstancesExportExport1"
import { useElsaWorkflowsApiEndpointsWorkflowInstancesBulkCancelBulkCancel } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesBulkCancelBulkCancel"
import { useElsaWorkflowsApiEndpointsWorkflowInstancesBulkDeleteBulkDelete1 } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesBulkDeleteBulkDelete1"
import { useElsaWorkflowsApiEndpointsWorkflowInstancesCancelCancel } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesCancelCancel"
import { useElsaWorkflowsApiEndpointsWorkflowInstancesDeleteDelete } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesDeleteDelete"
import { useGetElsaWorkflowsApiEndpointsWorkflowInstancesListList } from "@/api/generated/hooks/elsa/useGetElsaWorkflowsApiEndpointsWorkflowInstancesListList"
import { toast } from "@/components/ui/toast"
import { formatWorkflowError } from "@/lib/workflows/elsa-api-parsers"
import { parsePagedInstances } from "@/lib/workflows/elsa-instance-parsers"
import {
  asElsaOptions,
  asElsaRequest,
  triggerJsonDownload,
} from "@/lib/workflows/elsa-request-helpers"
import type { WorkflowInstanceListFilters } from "@/lib/workflows/workflow-types"

export function useWorkflowInstancesList(filters: WorkflowInstanceListFilters) {
  const body = React.useMemo(
    () =>
      asElsaRequest({
        page: Math.max(0, filters.page - 1),
        pageSize: filters.pageSize,
        searchTerm: filters.searchTerm.trim() || undefined,
        status: filters.status !== "all" ? filters.status : undefined,
        subStatus: filters.subStatus !== "all" ? filters.subStatus : undefined,
        definitionId: filters.definitionId !== "all" ? filters.definitionId : undefined,
        orderBy: "Created",
        orderDirection: "Descending",
      }),
    [filters]
  )

  const query = useGetElsaWorkflowsApiEndpointsWorkflowInstancesListList({
    body,
  })
  const paged = React.useMemo(() => parsePagedInstances(query.data), [query.data])

  return { ...query, paged }
}

function notifyInstanceError(title: string, err: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatWorkflowError(err, fallback),
  })
}

export function useWorkflowInstanceMutations() {
  const queryClient = useQueryClient()

  const invalidateInstances = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: [{ url: "/api/v1/elsa/workflow-instances" }],
    })
    void queryClient.invalidateQueries({
      queryKey: ["elsa-workflow-instance"],
    })
  }, [queryClient])

  const cancelMutation = useElsaWorkflowsApiEndpointsWorkflowInstancesCancelCancel({
    mutation: {
      onSuccess: () => {
        invalidateInstances()
        toast.add({
          type: "success",
          title: i18n.t("workflowsUi.running.toasts.instanceCancelled"),
        })
      },
      onError: (err) =>
        notifyInstanceError(
          i18n.t("workflowsUi.running.toasts.cancelFailed"),
          err,
          i18n.t("workflowsUi.running.toasts.cancelFailedDesc")
        ),
    },
  })

  const deleteMutation = useElsaWorkflowsApiEndpointsWorkflowInstancesDeleteDelete({
    mutation: {
      onSuccess: () => {
        invalidateInstances()
        toast.add({ type: "success", title: i18n.t("workflowsUi.running.toasts.instanceDeleted") })
      },
      onError: (err) =>
        notifyInstanceError(
          i18n.t("workflowsUi.running.toasts.deleteFailed"),
          err,
          i18n.t("workflowsUi.running.toasts.deleteFailedDesc")
        ),
    },
  })

  const bulkCancel = useElsaWorkflowsApiEndpointsWorkflowInstancesBulkCancelBulkCancel({
    mutation: {
      onSuccess: () => {
        invalidateInstances()
        toast.add({
          type: "success",
          title: i18n.t("workflowsUi.running.toasts.bulkInstancesCancelled"),
        })
      },
      onError: (err) =>
        notifyInstanceError(
          i18n.t("workflowsUi.running.toasts.bulkCancelFailed"),
          err,
          i18n.t("workflowsUi.shared.toasts.genericFailed")
        ),
    },
  })

  const bulkDelete = useElsaWorkflowsApiEndpointsWorkflowInstancesBulkDeleteBulkDelete1({
    mutation: {
      onSuccess: () => {
        invalidateInstances()
        toast.add({
          type: "success",
          title: i18n.t("workflowsUi.running.toasts.bulkInstancesDeleted"),
        })
      },
      onError: (err) =>
        notifyInstanceError(
          i18n.t("workflowsUi.running.toasts.bulkDeleteFailed"),
          err,
          i18n.t("workflowsUi.shared.toasts.genericFailed")
        ),
    },
  })

  const exportInstance = React.useCallback(async (id: string) => {
    try {
      const raw = await getElsaWorkflowsApiEndpointsWorkflowInstancesExportExport1(
        asElsaOptions({ path: { id } })
      ).unwrap()
      triggerJsonDownload(`instance-${id}.json`, raw)
    } catch (err) {
      notifyInstanceError(
        i18n.t("workflowsUi.running.toasts.exportFailed"),
        err,
        i18n.t("workflowsUi.running.toasts.exportInstanceFailedDesc")
      )
    }
  }, [])

  return {
    cancelInstance: (id: string) => cancelMutation.mutateAsync({ body: asElsaRequest({ id }) }),
    deleteInstance: (id: string) => deleteMutation.mutateAsync({ body: asElsaRequest({ id }) }),
    bulkCancelInstances: (ids: string[]) =>
      bulkCancel.mutateAsync({ body: asElsaRequest({ ids }) }),
    bulkDeleteInstances: (ids: string[]) =>
      bulkDelete.mutateAsync({ body: asElsaRequest({ ids }) }),
    exportInstance,
    isMutatingInstance:
      cancelMutation.isPending ||
      deleteMutation.isPending ||
      bulkCancel.isPending ||
      bulkDelete.isPending,
  }
}
