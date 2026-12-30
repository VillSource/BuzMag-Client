import * as React from "react"
import i18n from "@/lib/i18n"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsDispatchEndpoint } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsDispatchEndpoint"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsExecutePostEndpoint } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsExecutePostEndpoint"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionRevertVersion } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionRevertVersion"
import { getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1 } from "@/api/generated/clients/elsa/getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1"
import { postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1 } from "@/api/generated/clients/elsa/postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract"
import type { SaveWorkflowDefinitionRequest } from "@/api/generated/types/SaveWorkflowDefinitionRequest"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { toast } from "@/components/ui/toast"
import { formatWorkflowError } from "@/lib/workflows/elsa-api-parsers"
import { extractNewInstanceId } from "@/lib/workflows/elsa-instance-parsers"
import {
  asElsaOptions,
  asElsaRequest,
  triggerJsonDownload,
} from "@/lib/workflows/elsa-request-helpers"
import type { WorkflowRunRequestPayload } from "@/lib/workflows/workflow-types"

function notifyDefError(title: string, err: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatWorkflowError(err, fallback),
  })
}

async function exportDefinitionToFile(definitionId: string, filenameBase?: string | null) {
  try {
    const raw = await getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1(
      asElsaOptions({
        path: { definitionId },
        query: { versionOptions: "Latest" },
      })
    ).unwrap()
    const safe = (filenameBase || definitionId).replace(/[^a-zA-Z0-9_-]/g, "-").toLowerCase()
    triggerJsonDownload(`${safe}.workflow.json`, raw)
  } catch (e) {
    notifyDefError(
      i18n.t("workflowsUi.definitions.toasts.exportFailed"),
      e,
      i18n.t("workflowsUi.definitions.toasts.exportFailedDesc")
    )
  }
}

async function executeOrDispatchWorkflow(payload: WorkflowRunRequestPayload) {
  const parsedInput = payload.inputJson?.trim()
    ? (JSON.parse(payload.inputJson) as Record<string, unknown>)
    : undefined
  const reqBody = {
    correlationId: payload.correlationId?.trim() || undefined,
    versionOptions: payload.versionOptions || "Latest",
    input: parsedInput,
  }
  const reqOptions = {
    path: { definitionId: payload.definitionId },
    body: reqBody,
  }
  if (payload.mode === "dispatch") {
    return elsaWorkflowsApiEndpointsWorkflowDefinitionsDispatchEndpoint(
      asElsaOptions(reqOptions)
    ).unwrap()
  }
  return elsaWorkflowsApiEndpointsWorkflowDefinitionsExecutePostEndpoint(
    asElsaOptions(reqOptions)
  ).unwrap()
}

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
  const publish = useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("workflowsUi.definitions.toasts.published") })
      },
      onError: (e) =>
        notifyDefError(
          i18n.t("workflowsUi.definitions.toasts.publishFailed"),
          e,
          i18n.t("workflowsUi.definitions.toasts.publishFailedDesc")
        ),
    },
  })
  const retract = useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("workflowsUi.definitions.toasts.unpublished") })
      },
      onError: (e) =>
        notifyDefError(
          i18n.t("workflowsUi.definitions.toasts.retractFailed"),
          e,
          i18n.t("workflowsUi.definitions.toasts.retractFailedDesc")
        ),
    },
  })
  const remove = useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("workflowsUi.definitions.toasts.deleted") })
      },
      onError: (e) =>
        notifyDefError(
          i18n.t("workflowsUi.definitions.toasts.deleteFailed"),
          e,
          i18n.t("workflowsUi.definitions.toasts.deleteFailedDesc")
        ),
    },
  })
  return { save, publish, retract, remove }
}

function useDefinitionBulkMutations(invalidate: () => void) {
  const bulkPublish = useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({
          type: "success",
          title: i18n.t("workflowsUi.definitions.toasts.bulkPublished"),
        })
      },
      onError: (e) =>
        notifyDefError(
          i18n.t("workflowsUi.definitions.toasts.bulkPublishFailed"),
          e,
          i18n.t("workflowsUi.shared.toasts.genericFailed")
        ),
    },
  })
  const bulkRetract = useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({
          type: "success",
          title: i18n.t("workflowsUi.definitions.toasts.bulkRetracted"),
        })
      },
      onError: (e) =>
        notifyDefError(
          i18n.t("workflowsUi.definitions.toasts.bulkRetractFailed"),
          e,
          i18n.t("workflowsUi.shared.toasts.genericFailed")
        ),
    },
  })
  const bulkDelete = useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("workflowsUi.definitions.toasts.bulkDeleted") })
      },
      onError: (e) =>
        notifyDefError(
          i18n.t("workflowsUi.definitions.toasts.bulkDeleteFailed"),
          e,
          i18n.t("workflowsUi.shared.toasts.genericFailed")
        ),
    },
  })
  return { bulkPublish, bulkRetract, bulkDelete }
}

function useDefinitionAdvancedMutations(
  invalidate: (definitionId?: string) => void,
  queryClient: ReturnType<typeof useQueryClient>
) {
  const revertMutation = useMutation({
    mutationFn: (params: { definitionId: string; version: number }) =>
      elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionRevertVersion(
        asElsaOptions({ path: params })
      ).unwrap(),
    onSuccess: (_, vars) => {
      invalidate(vars.definitionId)
      toast.add({
        type: "success",
        title: i18n.t("workflowsUi.definitions.toasts.revertedVersion", { version: vars.version }),
      })
    },
    onError: (e) =>
      notifyDefError(
        i18n.t("workflowsUi.definitions.toasts.revertFailed"),
        e,
        i18n.t("workflowsUi.definitions.toasts.revertFailedDesc")
      ),
  })

  const importMutation = useMutation({
    mutationFn: (model: WorkflowDefinitionModel) =>
      postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1(
        asElsaOptions({ body: model })
      ).unwrap(),
    onSuccess: () => {
      invalidate()
      toast.add({ type: "success", title: i18n.t("workflowsUi.definitions.toasts.imported") })
    },
    onError: (e) =>
      notifyDefError(
        i18n.t("workflowsUi.definitions.toasts.importFailed"),
        e,
        i18n.t("workflowsUi.definitions.toasts.importFailedDesc")
      ),
  })

  const runMutation = useMutation({
    mutationFn: executeOrDispatchWorkflow,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [{ url: "/api/v1/elsa/workflow-instances" }] })
    },
    onError: (e) =>
      notifyDefError(
        i18n.t("workflowsUi.definitions.toasts.executionFailed"),
        e,
        i18n.t("workflowsUi.definitions.toasts.executionFailedDesc")
      ),
  })

  return { revertMutation, importMutation, runMutation }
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
