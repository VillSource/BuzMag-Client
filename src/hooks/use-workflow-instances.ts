import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { elsaWorkflowsApiEndpointsActivityExecutionSummariesListSummariesEndpoint } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsActivityExecutionSummariesListSummariesEndpoint"
import { elsaWorkflowsApiEndpointsActivityExecutionsListList } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsActivityExecutionsListList"
import { elsaWorkflowsApiEndpointsWorkflowInstancesGetGet } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowInstancesGetGet"
import { elsaWorkflowsApiEndpointsWorkflowInstancesJournalListGet } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowInstancesJournalListGet"
import { elsaWorkflowsApiEndpointsWorkflowInstancesVariablesListList } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowInstancesVariablesListList"
import { getWorkflowDefinitionById } from "@/api/generated/clients/elsa/getWorkflowDefinitionById"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { useImmersiveMobileShell } from "@/components/shell/shell-chrome-context"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkflowCatalog } from "@/hooks/use-workflow-catalog"
import { useElkLaidOutGraph } from "@/hooks/use-workflow-elk-layout"
import { useWorkflowInstanceSubflow } from "@/hooks/use-workflow-instance-subflow"
import { useAutoCollapseSecondaryNav } from "@/hooks/use-workflow-studio"
import { parseWorkflowDefinitionModel } from "@/lib/workflows/elsa-api-parsers"
import { deserializeDefinitionToFlow } from "@/lib/workflows/elsa-flowchart-codec"
import {
  buildExecutionOverlayMap,
  parseActivityExecutions,
  parseExecutionSummaries,
  parseInstanceVariables,
  parseJournalRecords,
  parseWorkflowInstanceModel,
} from "@/lib/workflows/elsa-instance-parsers"
import { asElsaOptions } from "@/lib/workflows/elsa-request-helpers"
import type {
  DeserializedWorkflowGraph,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export {
  useWorkflowInstanceMutations,
  useWorkflowInstancesList,
} from "@/hooks/use-workflow-instance-mutations"

const LIVE_POLL_MS = 3000

function applyNodeSelectionHighlight(
  base: DeserializedWorkflowGraph,
  selectedNodeId: string | null
): DeserializedWorkflowGraph {
  const cloned = structuredClone(base)
  for (const node of cloned.nodes) {
    const active = node.id === selectedNodeId
    node.selected = active
    node.data.isHighlightedStep = active
  }
  return cloned
}

function useInstanceCoreQueries(instanceId: string, autoPoll: boolean) {
  const instanceQuery = useQuery<WorkflowInstanceModel | null>({
    queryKey: ["elsa-workflow-instance", instanceId],
    enabled: Boolean(instanceId),
    refetchInterval: (q) =>
      autoPoll && q.state.data?.status === "Running" ? LIVE_POLL_MS : false,
    queryFn: async ({ signal }) =>
      parseWorkflowInstanceModel(
        await elsaWorkflowsApiEndpointsWorkflowInstancesGetGet(
          asElsaOptions({ path: { id: instanceId }, signal })
        ).unwrap()
      ),
  })

  const instance = instanceQuery.data ?? null
  const pollInterval: number | false =
    autoPoll && instance?.status === "Running" ? LIVE_POLL_MS : false
  const defVersionId = instance?.definitionVersionId ?? null

  const definitionQuery = useQuery({
    queryKey: ["elsa-workflow-definition-by-version-id", defVersionId],
    enabled: Boolean(defVersionId),
    staleTime: 60_000,
    queryFn: async ({ signal }) =>
      parseWorkflowDefinitionModel(
        await getWorkflowDefinitionById(
          asElsaOptions({ path: { id: defVersionId ?? "" }, signal })
        ).unwrap()
      ),
  })

  return { instanceQuery, definitionQuery, instance, pollInterval }
}

function useInstanceTelemetryQueries(
  instanceId: string,
  pollInterval: number | false
) {
  const summaries = useQuery({
    queryKey: ["elsa-instance-execution-summaries", instanceId],
    enabled: Boolean(instanceId),
    refetchInterval: pollInterval,
    queryFn: async ({ signal }) =>
      parseExecutionSummaries(
        await elsaWorkflowsApiEndpointsActivityExecutionSummariesListSummariesEndpoint(
          asElsaOptions({ query: { workflowInstanceId: instanceId }, signal })
        ).unwrap()
      ),
  })

  const journal = useQuery({
    queryKey: ["elsa-instance-journal", instanceId],
    enabled: Boolean(instanceId),
    refetchInterval: pollInterval,
    queryFn: async ({ signal }) =>
      parseJournalRecords(
        await elsaWorkflowsApiEndpointsWorkflowInstancesJournalListGet(
          asElsaOptions({
            path: { id: instanceId },
            query: { page: 0, pageSize: 200 },
            signal,
          })
        ).unwrap()
      ),
  })

  const variables = useQuery({
    queryKey: ["elsa-instance-variables", instanceId],
    enabled: Boolean(instanceId),
    refetchInterval: pollInterval,
    queryFn: async ({ signal }) =>
      parseInstanceVariables(
        await elsaWorkflowsApiEndpointsWorkflowInstancesVariablesListList(
          asElsaOptions({ path: { id: instanceId }, signal })
        ).unwrap()
      ),
  })

  return { summaries, journal, variables }
}

function useSelectedNodeExecutions(params: {
  instanceId: string
  selectedNodeId: string | null
  selectedActivityNodeId: string | null
  pollInterval: number | false
}) {
  const { instanceId, selectedNodeId, selectedActivityNodeId, pollInterval } =
    params
  return useQuery({
    queryKey: [
      "elsa-node-activity-executions",
      instanceId,
      selectedActivityNodeId,
      selectedNodeId,
    ],
    enabled: Boolean(instanceId && selectedNodeId),
    refetchInterval: pollInterval,
    queryFn: async ({ signal }) =>
      parseActivityExecutions(
        await elsaWorkflowsApiEndpointsActivityExecutionsListList(
          asElsaOptions({
            query: {
              workflowInstanceId: instanceId,
              activityNodeId: selectedActivityNodeId || undefined,
              activityId: selectedActivityNodeId
                ? undefined
                : (selectedNodeId ?? undefined),
            },
            signal,
          })
        ).unwrap()
      ),
  })
}

function resolveSelectedActivityNodeId(
  selectedGraphNode: DeserializedWorkflowGraph["nodes"][number] | null,
  selectedNodeId: string | null,
  executionMap: ReturnType<typeof buildExecutionOverlayMap>
): string | null {
  const fromNode = selectedGraphNode?.data.activity.nodeId
  if (fromNode) return fromNode
  if (!selectedNodeId) return null
  return executionMap.get(selectedNodeId)?.activityNodeId ?? null
}

export function useWorkflowInstanceExecutionViewer(instanceId: string) {
  const isMobile = useIsMobile()
  useImmersiveMobileShell(isMobile)
  useAutoCollapseSecondaryNav(isMobile)

  const [autoPoll, setAutoPoll] = React.useState(true)
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null)
  const [layoutOverride, setLayoutOverride] = React.useState<WorkflowLayoutDirection | null>(null)
  const subflow = useWorkflowInstanceSubflow(setSelectedNodeId)
  const catalog = useWorkflowCatalog()

  const core = useInstanceCoreQueries(instanceId, autoPoll)
  const telemetry = useInstanceTelemetryQueries(instanceId, core.pollInterval)

  const executionMap = React.useMemo(
    () => buildExecutionOverlayMap(telemetry.summaries.data ?? []),
    [telemetry.summaries.data]
  )

  const baseGraph = React.useMemo(
    () =>
      deserializeDefinitionToFlow({
        definition: subflow.resolveEffectiveDefinition(core.definitionQuery.data),
        descriptorMap: catalog.descriptorMap,
        executionMap,
        forceReadOnly: true,
      }),
    [catalog.descriptorMap, core.definitionQuery.data, executionMap, subflow]
  )

  const laidOutGraph = useElkLaidOutGraph(baseGraph, layoutOverride)

  const graph = React.useMemo(
    () => applyNodeSelectionHighlight(laidOutGraph, selectedNodeId),
    [laidOutGraph, selectedNodeId]
  )

  const selectedGraphNode = React.useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId]
  )

  const selectedActivityNodeId = resolveSelectedActivityNodeId(
    selectedGraphNode,
    selectedNodeId,
    executionMap
  )

  const nodeExecutionsQuery = useSelectedNodeExecutions({
    instanceId,
    selectedNodeId,
    selectedActivityNodeId,
    pollInterval: core.pollInterval,
  })

  const refreshAll = React.useCallback(() => {
    void core.instanceQuery.refetch()
    void telemetry.summaries.refetch()
    void telemetry.journal.refetch()
    void telemetry.variables.refetch()
    void nodeExecutionsQuery.refetch()
  }, [core.instanceQuery, nodeExecutionsQuery, telemetry])

  return {
    isMobile,
    instance: core.instance,
    definition: core.definitionQuery.data ?? null,
    graph,
    setLayoutDirection: setLayoutOverride,
    executionMap,
    journal: telemetry.journal.data ?? [],
    variables: telemetry.variables.data ?? [],
    nodeExecutions: nodeExecutionsQuery.data ?? [],
    isLoadingNodeExecutions: nodeExecutionsQuery.isLoading,
    selectedGraphNode,
    selectedNodeId,
    setSelectedNodeId,
    subflowPath: subflow.subflowPath,
    openSubflow: subflow.openSubflow,
    navigateToSubflow: subflow.navigateToSubflow,
    autoPoll,
    setAutoPoll,
    isLoading: core.instanceQuery.isLoading || core.definitionQuery.isLoading,
    isError: core.instanceQuery.isError,
    refreshAll,
  }
}
