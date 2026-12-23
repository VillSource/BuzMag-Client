import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { elsaExpressionsJavaScriptEndpointsTypeDefinitionsGet } from "@/api/generated/clients/elsa/elsaExpressionsJavaScriptEndpointsTypeDefinitionsGet"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { buildLocalElsaTypings } from "@/lib/workflows/elsa-js-typings"
import { asElsaOptions } from "@/lib/workflows/elsa-request-helpers"

function extractDtsFromObject(rec: Record<string, unknown>): string {
  for (const key of ["data", "typeDefinitions", "content"]) {
    if (typeof rec[key] === "string") return rec[key]
  }
  return ""
}

function extractServerDts(payload: unknown): string {
  if (typeof payload === "object" && payload !== null) {
    return extractDtsFromObject(payload as Record<string, unknown>)
  }
  if (typeof payload !== "string") return ""
  const trimmed = payload.trim()
  if (!trimmed.startsWith("{")) return trimmed ? payload : ""
  try {
    return extractServerDts(JSON.parse(trimmed))
  } catch {
    return payload
  }
}

function buildVariablesPayload(variables: VariableDefinition[]) {
  return variables
    .filter((v) => Boolean(v.name?.trim()))
    .map((v) => ({
      id: v.id,
      name: v.name,
      typeName: v.typeName,
      isArray: v.isArray,
      storageDriverTypeName: v.storageDriverTypeName,
    }))
}

export interface UseWorkflowJsIntellisenseOptions {
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  enabled?: boolean
}

export function useWorkflowJsIntellisense({
  definitionId,
  variables,
  workflowInputs,
  workflowOutputs,
  enabled = true,
}: UseWorkflowJsIntellisenseOptions) {
  const localDts = React.useMemo(
    () =>
      buildLocalElsaTypings({
        variables,
        workflowInputs,
        workflowOutputs,
      }),
    [variables, workflowInputs, workflowOutputs]
  )

  const varsKey = React.useMemo(
    () =>
      variables
        .map((v) => `${v.id ?? ""}:${v.name ?? ""}:${v.typeName ?? ""}`)
        .join("|"),
    [variables]
  )

  const query = useQuery({
    queryKey: ["elsa", "js-type-definitions", definitionId ?? "", varsKey],
    enabled: Boolean(enabled && definitionId),
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      const result = await elsaExpressionsJavaScriptEndpointsTypeDefinitionsGet(
        asElsaOptions({
          path: { workflowDefinitionId: definitionId },
          body: { variables: buildVariablesPayload(variables) },
          parseAs: "text",
          signal,
        })
      ).unwrap()
      return extractServerDts(result)
    },
  })

  return {
    serverDts: query.data ?? "",
    localDts,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
  }
}
