import * as React from "react"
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

async function exportDefinitionToFile(
  definitionId: string,
  filenameBase?: string | null
) {
  try {
    const raw =
      await getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1(
        asElsaOptions({
          path: { definitionId },
          query: { versionOptions: "Latest" },
        })
      ).unwrap()
    const safe = (filenameBase || definitionId)
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .toLowerCase()
    triggerJsonDownload(`${safe}.workflow.json`, raw)
  } catch (e) {
    notifyDefError("Export failed", e, "Could not export workflow JSON.")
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
          toast.add({ type: "success", title: "Workflow saved & published" })
        }
      },
      onError: (e) => notifyDefError("Save failed", e, "Could not save."),
    },
  })
  const publish = useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish(
    {
      mutation: {
        onSuccess: () => {
          invalidate()
          toast.add({ type: "success", title: "Workflow published" })
        },
        onError: (e) => notifyDefError("Publish failed", e, "Publish failed."),
      },
    }
  )
  const retract = useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract(
    {
      mutation: {
        onSuccess: () => {
          invalidate()
          toast.add({ type: "success", title: "Workflow unpublished" })
        },
        onError: (e) => notifyDefError("Retract failed", e, "Retract failed."),
      },
    }
  )
  const remove = useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Workflow deleted" })
      },
      onError: (e) => notifyDefError("Delete failed", e, "Delete failed."),
    },
  })
  return { save, publish, retract, remove }
}

function useDefinitionBulkMutations(invalidate: () => void) {
  const bulkPublish =
    useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish({
      mutation: {
        onSuccess: () => {
          invalidate()
          toast.add({ type: "success", title: "Selected workflows published" })
        },
        onError: (e) => notifyDefError("Bulk publish failed", e, "Failed."),
      },
    })
  const bulkRetract =
    useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract({
      mutation: {
        onSuccess: () => {
          invalidate()
          toast.add({ type: "success", title: "Selected workflows retracted" })
        },
        onError: (e) => notifyDefError("Bulk retract failed", e, "Failed."),
      },
    })
  const bulkDelete =
    useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete({
      mutation: {
        onSuccess: () => {
          invalidate()
          toast.add({ type: "success", title: "Selected workflows deleted" })
        },
        onError: (e) => notifyDefError("Bulk delete failed", e, "Failed."),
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
      toast.add({ type: "success", title: `Reverted to v${vars.version}` })
    },
    onError: (e) => notifyDefError("Revert failed", e, "Could not revert."),
  })

  const importMutation = useMutation({
    mutationFn: (model: WorkflowDefinitionModel) =>
      postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1(
        asElsaOptions({ body: model })
      ).unwrap(),
    onSuccess: () => {
      invalidate()
      toast.add({ type: "success", title: "Workflow JSON imported" })
    },
    onError: (e) => notifyDefError("Import failed", e, "Could not import."),
  })

  const runMutation = useMutation({
    mutationFn: executeOrDispatchWorkflow,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [{ url: "/api/v1/elsa/workflow-instances" }],
      })
    },
    onError: (e) => notifyDefError("Execution failed", e, "Could not run."),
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
    saveDefinition: (body: SaveWorkflowDefinitionRequest) =>
      lifecycle.save.mutateAsync({ body }),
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
