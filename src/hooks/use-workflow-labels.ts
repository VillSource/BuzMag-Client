import * as React from "react"
import i18n from "@/lib/i18n"
import { useQueryClient } from "@tanstack/react-query"
import { useElsaLabelsEndpointsLabelsDeleteDelete } from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsDeleteDelete"
import {
  elsaLabelsEndpointsLabelsListListQueryKey,
  useElsaLabelsEndpointsLabelsListList,
} from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsListList"
import { useElsaLabelsEndpointsLabelsPostCreate } from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsPostCreate"
import { useElsaLabelsEndpointsLabelsUpdateUpdate } from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsUpdateUpdate"
import {
  elsaLabelsEndpointsWorkflowDefinitionLabelsListListQueryKey,
  useElsaLabelsEndpointsWorkflowDefinitionLabelsListList,
} from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsWorkflowDefinitionLabelsListList"
import { useElsaLabelsEndpointsWorkflowDefinitionLabelsUpdateUpdate } from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsWorkflowDefinitionLabelsUpdateUpdate"
import { toast } from "@/components/ui/toast"
import {
  formatWorkflowError,
  parseDefinitionLabelIds,
  parseWorkflowLabels,
} from "@/lib/workflows/elsa-api-parsers"
import { asElsaRequest } from "@/lib/workflows/elsa-request-helpers"

export function useWorkflowLabelsQuery() {
  const requestBody = React.useMemo(() => asElsaRequest({ page: 0, pageSize: 100 }), [])
  const query = useElsaLabelsEndpointsLabelsListList({ body: requestBody })
  const labels = React.useMemo(() => parseWorkflowLabels(query.data), [query.data])
  const labelMap = React.useMemo(() => new Map(labels.map((item) => [item.id, item])), [labels])

  return { ...query, labels, labelMap }
}

export function useDefinitionLabelsQuery(definitionVersionOrId: string | null) {
  const enabled = Boolean(definitionVersionOrId)
  const body = React.useMemo(
    () => asElsaRequest({ id: definitionVersionOrId ?? "" }),
    [definitionVersionOrId]
  )
  const query = useElsaLabelsEndpointsWorkflowDefinitionLabelsListList(
    { body },
    { query: { enabled } }
  )
  const labelIds = React.useMemo(() => parseDefinitionLabelIds(query.data), [query.data])

  return { ...query, labelIds }
}

export interface SaveWorkflowLabelInput {
  name: string
  description?: string
  color: string
}

function notifyLabelError(title: string, err: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatWorkflowError(err, fallback),
  })
}

export function useWorkflowLabelMutations() {
  const queryClient = useQueryClient()

  const invalidateLabels = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: [{ url: "/api/v1/elsa/labels" }],
    })
    void queryClient.invalidateQueries({
      queryKey: elsaLabelsEndpointsLabelsListListQueryKey({
        body: asElsaRequest({ page: 0, pageSize: 100 }),
      }),
    })
  }, [queryClient])

  const createMutation = useElsaLabelsEndpointsLabelsPostCreate({
    mutation: {
      onSuccess: () => {
        invalidateLabels()
        toast.add({ type: "success", title: i18n.t("workflowsUi.labels.toasts.created") })
      },
      onError: (err) =>
        notifyLabelError(
          i18n.t("workflowsUi.labels.toasts.createFailed"),
          err,
          i18n.t("workflowsUi.labels.toasts.createFailedDesc")
        ),
    },
  })

  const updateMutation = useElsaLabelsEndpointsLabelsUpdateUpdate({
    mutation: {
      onSuccess: () => {
        invalidateLabels()
        toast.add({ type: "success", title: i18n.t("workflowsUi.labels.toasts.updated") })
      },
      onError: (err) =>
        notifyLabelError(
          i18n.t("workflowsUi.labels.toasts.updateFailed"),
          err,
          i18n.t("workflowsUi.labels.toasts.updateFailedDesc")
        ),
    },
  })

  const deleteMutation = useElsaLabelsEndpointsLabelsDeleteDelete({
    mutation: {
      onSuccess: () => {
        invalidateLabels()
        toast.add({ type: "success", title: i18n.t("workflowsUi.labels.toasts.deleted") })
      },
      onError: (err) =>
        notifyLabelError(
          i18n.t("workflowsUi.labels.toasts.deleteFailed"),
          err,
          i18n.t("workflowsUi.labels.toasts.deleteFailedDesc")
        ),
    },
  })

  const assignMutation = useElsaLabelsEndpointsWorkflowDefinitionLabelsUpdateUpdate({
    mutation: {
      onSuccess: (_, variables) => {
        const rawBody = variables.body as unknown as Record<string, unknown>
        const targetId = typeof rawBody.id === "string" ? rawBody.id : ""
        void queryClient.invalidateQueries({
          queryKey: elsaLabelsEndpointsWorkflowDefinitionLabelsListListQueryKey({
            body: asElsaRequest({ id: targetId }),
          }),
        })
        toast.add({ type: "success", title: i18n.t("workflowsUi.labels.toasts.assigned") })
      },
      onError: (err) =>
        notifyLabelError(
          i18n.t("workflowsUi.labels.toasts.assignFailed"),
          err,
          i18n.t("workflowsUi.labels.toasts.assignFailedDesc")
        ),
    },
  })

  return {
    createLabel: (input: SaveWorkflowLabelInput) =>
      createMutation.mutateAsync({
        body: asElsaRequest({
          name: input.name.trim(),
          description: input.description?.trim() || null,
          color: input.color,
        }),
      }),
    updateLabel: (id: string, input: SaveWorkflowLabelInput) =>
      updateMutation.mutateAsync({
        body: asElsaRequest({
          id,
          name: input.name.trim(),
          description: input.description?.trim() || null,
          color: input.color,
        }),
      }),
    deleteLabel: (id: string) => deleteMutation.mutateAsync({ body: asElsaRequest({ id }) }),
    assignDefinitionLabels: (id: string, labelIds: string[]) =>
      assignMutation.mutateAsync({ body: asElsaRequest({ id, ids: labelIds }) }),
    isSavingLabel: createMutation.isPending || updateMutation.isPending,
    isDeletingLabel: deleteMutation.isPending,
    isAssigningLabels: assignMutation.isPending,
  }
}
