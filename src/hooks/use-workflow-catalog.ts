import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { elsaWorkflowsApiEndpointsActivityDescriptorOptionsGetGet } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsActivityDescriptorOptionsGetGet"
import { useElsaWorkflowsApiEndpointsActivityDescriptorsListList } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsActivityDescriptorsListList"
import { useElsaWorkflowsApiEndpointsIncidentStrategiesListList } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsIncidentStrategiesListList"
import { useElsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList"
import { useElsaWorkflowsApiEndpointsStorageDriversListList } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsStorageDriversListList"
import { useElsaWorkflowsApiEndpointsVariableTypesListList } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsVariableTypesListList"
import { useElsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList } from "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import {
  groupDescriptorsByCategory,
  parseActivityDescriptors,
  parseExpressionDescriptors,
  parsePropertyOptions,
  parseStrategyOptions,
} from "@/lib/workflows/elsa-api-parsers"
import { asElsaOptions } from "@/lib/workflows/elsa-request-helpers"

const CATALOG_STALE_MS = 5 * 60_000

const FALLBACK_STORAGE_DRIVERS = [
  {
    label: "Workflow Instance",
    value: "Elsa.Workflows.Runtime.WorkflowInstanceStorageDriver",
  },
  {
    label: "Memory",
    value: "Elsa.Workflows.MemoryStorageDriver",
  },
]

export function useWorkflowCatalog() {
  const activitiesQuery =
    useElsaWorkflowsApiEndpointsActivityDescriptorsListList({
      query: { staleTime: CATALOG_STALE_MS },
    })
  const expressionsQuery =
    useElsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList({
      query: { staleTime: CATALOG_STALE_MS },
    })
  const variableTypesQuery = useElsaWorkflowsApiEndpointsVariableTypesListList({
    query: { staleTime: CATALOG_STALE_MS },
  })
  const storageDriversQuery = useElsaWorkflowsApiEndpointsStorageDriversListList({
    query: { staleTime: CATALOG_STALE_MS },
  })
  const activationQuery =
    useElsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList({
      query: { staleTime: CATALOG_STALE_MS },
    })
  const incidentQuery = useElsaWorkflowsApiEndpointsIncidentStrategiesListList({
    query: { staleTime: CATALOG_STALE_MS },
  })

  const descriptors = React.useMemo(
    () => parseActivityDescriptors(activitiesQuery.data),
    [activitiesQuery.data]
  )

  const descriptorMap = React.useMemo(() => {
    const map = new Map<string, ActivityDescriptor>()
    for (const item of descriptors) {
      if (item.typeName) {
        map.set(item.typeName, item)
      }
    }
    return map
  }, [descriptors])

  const categorizedDescriptors = React.useMemo(
    () => groupDescriptorsByCategory(descriptors),
    [descriptors]
  )

  const expressionDescriptors = React.useMemo(
    () => parseExpressionDescriptors(expressionsQuery.data),
    [expressionsQuery.data]
  )

  const variableTypeOptions = React.useMemo(() => {
    const parsed = parseStrategyOptions(variableTypesQuery.data)
    if (parsed.length > 0) {
      return parsed
    }
    return [
      { label: "String", value: "String" },
      { label: "Int32", value: "Int32" },
      { label: "Boolean", value: "Boolean" },
      { label: "Object", value: "Object" },
      { label: "Array", value: "Object[]" },
    ]
  }, [variableTypesQuery.data])

  const storageDriverOptions = React.useMemo(() => {
    const parsed = parseStrategyOptions(storageDriversQuery.data)
    return parsed.length > 0 ? parsed : FALLBACK_STORAGE_DRIVERS
  }, [storageDriversQuery.data])

  const activationStrategies = React.useMemo(
    () => parseStrategyOptions(activationQuery.data),
    [activationQuery.data]
  )

  const incidentStrategies = React.useMemo(
    () => parseStrategyOptions(incidentQuery.data),
    [incidentQuery.data]
  )

  return {
    descriptors,
    descriptorMap,
    categorizedDescriptors,
    expressionDescriptors,
    variableTypeOptions,
    storageDriverOptions,
    activationStrategies,
    incidentStrategies,
    isLoadingCatalog: activitiesQuery.isLoading,
    isCatalogError: activitiesQuery.isError,
    refetchCatalog: () => void activitiesQuery.refetch(),
  }
}

function alternatePropertyCasing(name: string): string | null {
  if (!name) return null
  const first = name.charAt(0)
  const flipped =
    first === first.toUpperCase()
      ? first.toLowerCase() + name.slice(1)
      : first.toUpperCase() + name.slice(1)
  return flipped !== name ? flipped : null
}

async function fetchActivityPropertyOptions(
  activityTypeName: string,
  propertyName: string,
  signal: AbortSignal
) {
  const raw = await elsaWorkflowsApiEndpointsActivityDescriptorOptionsGetGet(
    asElsaOptions({
      path: { activityTypeName, propertyName },
      body: { activityTypeName, propertyName, context: {} },
      signal,
    })
  ).unwrap()
  return parsePropertyOptions(raw)
}

export function useActivityPropertyOptions(params: {
  activityTypeName?: string
  propertyName?: string
  enabled: boolean
}) {
  const { activityTypeName, propertyName, enabled } = params
  const canFetch = Boolean(enabled && activityTypeName && propertyName)

  return useQuery({
    queryKey: [
      "elsa-activity-property-options",
      activityTypeName,
      propertyName,
    ],
    enabled: canFetch,
    staleTime: CATALOG_STALE_MS,
    queryFn: async ({ signal }) => {
      const typeName = activityTypeName ?? ""
      const propName = propertyName ?? ""
      try {
        const items = await fetchActivityPropertyOptions(typeName, propName, signal)
        if (items.length > 0) return items
      } catch {
        // Fallback to alternate property casing below
      }
      const alt = alternatePropertyCasing(propName)
      if (!alt) return []
      return fetchActivityPropertyOptions(typeName, alt, signal)
    },
  })
}
