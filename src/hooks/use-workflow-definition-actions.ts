import i18n from "@/lib/i18n"
import { useMutation, type useQueryClient } from "@tanstack/react-query"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsDispatchEndpoint } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsDispatchEndpoint"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsExecutePostEndpoint } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsExecutePostEndpoint"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionRevertVersion } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionRevertVersion"
import { getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1 } from "@/api/generated/clients/elsa/getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1"
import { postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1 } from "@/api/generated/clients/elsa/postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { toast } from "@/components/ui/toast"
import { formatWorkflowError } from "@/lib/workflows/elsa-api-parsers"
import { asElsaOptions, triggerJsonDownload } from "@/lib/workflows/elsa-request-helpers"
import type { WorkflowRunRequestPayload } from "@/lib/workflows/workflow-types"

export function notifyDefError(title: string, err: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatWorkflowError(err, fallback),
  })
}

export function defMutationOpts(opts: {
  invalidate: () => void
  successTitle: string
  errorTitle: string
  errorFallback: string
}) {
  return {
    mutation: {
      onSuccess: () => {
        opts.invalidate()
        toast.add({ type: "success", title: opts.successTitle })
      },
      onError: (e: unknown) => notifyDefError(opts.errorTitle, e, opts.errorFallback),
    },
  }
}

export async function exportDefinitionToFile(definitionId: string, filenameBase?: string | null) {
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

export function useDefinitionAdvancedMutations(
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
