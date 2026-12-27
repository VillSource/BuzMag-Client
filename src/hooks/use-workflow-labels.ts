import * as React from "react"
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
  const requestBody = React.useMemo(
    () => asElsaRequest({ page: 0, pageSize: 100 }),
    []
  )
  const query = useElsaLabelsEndpointsLabelsListList({ body: requestBody })
  const labels = React.useMemo(
    () => parseWorkflowLabels(query.data),
    [query.data]
  )
  const labelMap = React.useMemo(
    () => new Map(labels.map((item) => [item.id, item])),
    [labels]
  )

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
  const labelIds = React.useMemo(
    () => parseDefinitionLabelIds(query.data),
    [query.data]
  )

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
        toast.add({ type: "success", title: "Label created" })
      },
      onError: (err) =>
        notifyLabelError("Could not create label", err, "Create failed."),
    },
  })

  const updateMutation = useElsaLabelsEndpointsLabelsUpdateUpdate({
    mutation: {
      onSuccess: () => {
        invalidateLabels()
        toast.add({ type: "success", title: "Label updated" })
      },
      onError: (err) =>
        notifyLabelError("Could not update label", err, "Update failed."),
    },
  })

  const deleteMutation = useElsaLabelsEndpointsLabelsDeleteDelete({
    mutation: {
      onSuccess: () => {
        invalidateLabels()
        toast.add({ type: "success", title: "Label deleted" })
      },
      onError: (err) =>
        notifyLabelError("Could not delete label", err, "Delete failed."),
    },
  })

  const assignMutation =
    useElsaLabelsEndpointsWorkflowDefinitionLabelsUpdateUpdate({
      mutation: {
        onSuccess: (_, variables) => {
          const rawBody = variables.body as unknown as Record<string, unknown>
          const targetId = typeof rawBody.id === "string" ? rawBody.id : ""
          void queryClient.invalidateQueries({
            queryKey:
              elsaLabelsEndpointsWorkflowDefinitionLabelsListListQueryKey({
                body: asElsaRequest({ id: targetId }),
              }),
          })
          toast.add({ type: "success", title: "Workflow labels updated" })
        },
        onError: (err) =>
          notifyLabelError("Label assignment failed", err, "Assign failed."),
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
    deleteLabel: (id: string) =>
      deleteMutation.mutateAsync({ body: asElsaRequest({ id }) }),
    assignDefinitionLabels: (id: string, labelIds: string[]) =>
      assignMutation.mutateAsync({ body: asElsaRequest({ id, ids: labelIds }) }),
    isSavingLabel: createMutation.isPending || updateMutation.isPending,
    isDeletingLabel: deleteMutation.isPending,
    isAssigningLabels: assignMutation.isPending,
  }
}
