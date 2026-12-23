import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1 } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1"
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionListVersions } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionListVersions"
import { useElsaWorkflowsApiEndpointsWorkflowDefinitionsListList } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsListList"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import {
  extractItemsArray,
  parsePagedDefinitions,
  parseWorkflowDefinitionModel,
} from "@/lib/workflows/elsa-api-parsers"
import { asElsaOptions, asElsaRequest } from "@/lib/workflows/elsa-request-helpers"
import type { WorkflowDefinitionListFilters } from "@/lib/workflows/workflow-types"

export { useWorkflowDefinitionMutations } from "@/hooks/use-workflow-definition-mutations"

function resolveVersionSelector(
  statusFilter: WorkflowDefinitionListFilters["statusFilter"]
): string {
  return statusFilter === "published" ? "Published" : "Latest"
}

export function useWorkflowDefinitionsList(
  filters: WorkflowDefinitionListFilters
) {
  const body = React.useMemo(
    () =>
      asElsaRequest({
        page: Math.max(0, filters.page - 1),
        pageSize: filters.pageSize,
        searchTerm: filters.searchTerm.trim() || undefined,
        versionOptions: resolveVersionSelector(filters.statusFilter),
        label: filters.labelId !== "all" ? filters.labelId : undefined,
      }),
    [filters]
  )

  const query = useElsaWorkflowsApiEndpointsWorkflowDefinitionsListList({ body })

  const paged = React.useMemo(() => {
    const parsed = parsePagedDefinitions(query.data)
    if (filters.statusFilter !== "draft") {
      return parsed
    }
    const drafts = parsed.items.filter((item) => !item.isPublished)
    return { items: drafts, totalCount: drafts.length }
  }, [filters.statusFilter, query.data])

  return { ...query, paged }
}

export function useWorkflowDefinitionDetail(
  definitionId: string | null,
  versionOptions = "Latest"
) {
  return useQuery({
    queryKey: [
      "elsa-workflow-definition-detail",
      definitionId,
      versionOptions,
    ],
    enabled: Boolean(definitionId),
    queryFn: async ({ signal }) => {
      const raw =
        await elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1(
          asElsaOptions({
            path: { definitionId: definitionId ?? "" },
            query: { versionOptions },
            signal,
          })
        ).unwrap()
      return parseWorkflowDefinitionModel(raw)
    },
  })
}

export function useWorkflowDefinitionVersions(definitionId: string | null) {
  return useQuery({
    queryKey: ["elsa-workflow-definition-versions", definitionId],
    enabled: Boolean(definitionId),
    queryFn: async ({ signal }) => {
      const raw =
        await elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionListVersions(
          asElsaOptions({
            path: { definitionId: definitionId ?? "" },
            signal,
          })
        ).unwrap()
      return extractItemsArray<LinkedWorkflowDefinitionSummary>(raw)
    },
  })
}
