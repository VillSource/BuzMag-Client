import * as React from "react"
import i18n from "@/lib/i18n"
import { useQueryClient } from "@tanstack/react-query"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract"
import type { SaveWorkflowDefinitionRequest } from "@/api/generated/types/SaveWorkflowDefinitionRequest"
import { toast } from "@/components/ui/toast"
import {
  defMutationOpts,
  exportDefinitionToFile,
  notifyDefError,
  useDefinitionAdvancedMutations,
} from "@/hooks/use-workflow-definition-actions"
import { extractNewInstanceId } from "@/lib/workflows/elsa-instance-parsers"
import { asElsaRequest } from "@/lib/workflows/elsa-request-helpers"
import type { WorkflowRunRequestPayload } from "@/lib/workflows/workflow-types"

function useDefinitionLifecycleMutations(
  invalidate: (definitionId?: string, options?: { includeDetail?: boolean }) => void
) {
  const save = useElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost({
    mutation: {
      onSuccess: (saved, vars) => {
        const targetId =
          (saved as { definitionId?: string } | null | undefined)?.definitionId ??
          vars.body.model?.definitionId
        invalidate(targetId, { includeDetail: false })
        if (vars.body.publish) {
          toast.add({
            type: "success",
            title: i18n.t("workflowsUi.definitions.toasts.savedAndPublished"),
          })
        }
      },
      onError: (e) =>
        notifyDefError(
          i18n.t("workflowsUi.definitions.toasts.saveFailed"),
          e,
          i18n.t("workflowsUi.definitions.toasts.saveFailedDesc")
        ),
    },
  })
  const publish = useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish(
    defMutationOpts({
      invalidate,
      successTitle: i18n.t("workflowsUi.definitions.toasts.published"),
      errorTitle: i18n.t("workflowsUi.definitions.toasts.publishFailed"),
      errorFallback: i18n.t("workflowsUi.definitions.toasts.publishFailedDesc"),
    })
  )
  const retract = useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract(
    defMutationOpts({
      invalidate,
      successTitle: i18n.t("workflowsUi.definitions.toasts.unpublished"),
      errorTitle: i18n.t("workflowsUi.definitions.toasts.retractFailed"),
      errorFallback: i18n.t("workflowsUi.definitions.toasts.retractFailedDesc"),
    })
  )
  const remove = useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete(
    defMutationOpts({
      invalidate,
      successTitle: i18n.t("workflowsUi.definitions.toasts.deleted"),
      errorTitle: i18n.t("workflowsUi.definitions.toasts.deleteFailed"),
      errorFallback: i18n.t("workflowsUi.definitions.toasts.deleteFailedDesc"),
    })
  )
  return { save, publish, retract, remove }
}

function useDefinitionBulkMutations(invalidate: () => void) {
  const bulkPublish = useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish(
    defMutationOpts({
      invalidate,
      successTitle: i18n.t("workflowsUi.definitions.toasts.bulkPublished"),
      errorTitle: i18n.t("workflowsUi.definitions.toasts.bulkPublishFailed"),
      errorFallback: i18n.t("workflowsUi.shared.toasts.genericFailed"),
    })
  )
  const bulkRetract = useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract(
    defMutationOpts({
      invalidate,
      successTitle: i18n.t("workflowsUi.definitions.toasts.bulkRetracted"),
      errorTitle: i18n.t("workflowsUi.definitions.toasts.bulkRetractFailed"),
      errorFallback: i18n.t("workflowsUi.shared.toasts.genericFailed"),
    })
  )
  const bulkDelete = useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete(
    defMutationOpts({
      invalidate,
      successTitle: i18n.t("workflowsUi.definitions.toasts.bulkDeleted"),
      errorTitle: i18n.t("workflowsUi.definitions.toasts.bulkDeleteFailed"),
      errorFallback: i18n.t("workflowsUi.shared.toasts.genericFailed"),
    })
  )
  return { bulkPublish, bulkRetract, bulkDelete }
}

export function useWorkflowDefinitionMutations() {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(
    (definitionId?: string, options?: { includeDetail?: boolean }) => {
      void queryClient.invalidateQueries({
        queryKey: [{ url: "/api/v1/elsa/workflow-definitions" }],
      })
      if (options?.includeDetail !== false) {
        void queryClient.invalidateQueries({
          queryKey: ["elsa-workflow-definition-detail"],
        })
      }
      if (definitionId) {
        void queryClient.invalidateQueries({
          queryKey: ["elsa-workflow-definition-versions", definitionId],
        })
      }
    },
    [queryClient]
  )

  const lifecycle = useDefinitionLifecycleMutations(invalidate)
  const bulk = useDefinitionBulkMutations(invalidate)
  const advanced = useDefinitionAdvancedMutations(invalidate, queryClient)

  return {
    saveDefinition: (body: SaveWorkflowDefinitionRequest) => lifecycle.save.mutateAsync({ body }),
    isSaving: lifecycle.save.isPending,
    publishDefinition: (id: string) =>
      lifecycle.publish.mutateAsync({ body: asElsaRequest({ definitionId: id }) }),
    retractDefinition: (id: string) =>
      lifecycle.retract.mutateAsync({ body: asElsaRequest({ definitionId: id }) }),
    deleteDefinition: (id: string) =>
      lifecycle.remove.mutateAsync({ body: asElsaRequest({ definitionId: id }) }),
    bulkPublishDefinitions: (ids: string[]) =>
      bulk.bulkPublish.mutateAsync({ body: asElsaRequest({ definitionIds: ids }) }),
    bulkRetractDefinitions: (ids: string[]) =>
      bulk.bulkRetract.mutateAsync({ body: asElsaRequest({ definitionIds: ids }) }),
    bulkDeleteDefinitions: (ids: string[]) =>
      bulk.bulkDelete.mutateAsync({ body: asElsaRequest({ definitionIds: ids }) }),
    revertToVersion: advanced.revertMutation.mutateAsync,
    isReverting: advanced.revertMutation.isPending,
    importWorkflowJson: advanced.importMutation.mutateAsync,
    isImporting: advanced.importMutation.isPending,
    runWorkflow: async (payload: WorkflowRunRequestPayload) =>
      extractNewInstanceId(await advanced.runMutation.mutateAsync(payload)),
    isRunningWorkflow: advanced.runMutation.isPending,
    exportDefinition: exportDefinitionToFile,
    isMutatingList:
      lifecycle.publish.isPending ||
      lifecycle.retract.isPending ||
      lifecycle.remove.isPending ||
      bulk.bulkPublish.isPending ||
      bulk.bulkRetract.isPending ||
      bulk.bulkDelete.isPending,
  }
}
