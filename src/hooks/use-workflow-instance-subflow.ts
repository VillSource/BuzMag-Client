import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import type { WorkflowExecutionLogRecord } from "@/api/generated/types/WorkflowExecutionLogRecord"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import {
  applyInspectViewAndHover,
  cloneGraphForInspect,
  enrichGraphWithInspectMeta,
} from "@/lib/workflows/elsa-execution-inference"
import {
  buildExecutionStory,
  buildWorkflowExecutionSummary,
} from "@/lib/workflows/elsa-execution-story"
import { readContainerAtPath, type SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import {
  applyFaultMarkersToGraph,
  collectFaultedActivityIds,
  collectFaultedParentsAtPath,
} from "@/lib/workflows/elsa-subworkflow-locate"
import type {
  ActivityExecutionOverlay,
  DeserializedWorkflowGraph,
  InspectHoverTarget,
  WorkflowInspectViewMode,
} from "@/lib/workflows/workflow-types"

export function useInstanceDerivedInspectState(options: {
  laidOutGraph: DeserializedWorkflowGraph
  definition: LinkedWorkflowDefinitionModel | null | undefined
  instance: WorkflowInstanceModel | null
  executionMap: Map<string, ActivityExecutionOverlay>
  summaries: ActivityExecutionRecordSummary[]
  journal: WorkflowExecutionLogRecord[]
  subflowPath: SubflowPathSegment[]
  selectedNodeId: string | null
  selectedEdgeId: string | null
  selectEdge: (id: string | null) => void
  viewMode: WorkflowInspectViewMode
  hoverTarget: InspectHoverTarget | null
}) {
  const { t } = useTranslation()
  const {
    laidOutGraph,
    definition,
    instance,
    executionMap,
    summaries,
    journal,
    subflowPath,
    selectedNodeId,
    selectedEdgeId,
    selectEdge,
    viewMode,
    hoverTarget,
  } = options

  const faultedParents = React.useMemo(() => {
    const faultedIds = collectFaultedActivityIds({
      executionMap,
      incidents: instance?.workflowState?.incidents,
      journal,
    })
    return collectFaultedParentsAtPath({
      root: definition?.root,
      currentPath: subflowPath,
      faultedIds,
    })
  }, [definition?.root, executionMap, instance?.workflowState?.incidents, journal, subflowPath])

  const graph = React.useMemo(() => {
    const highlighted = applyNodeSelectionHighlight(
      laidOutGraph,
      selectedNodeId,
      selectedEdgeId,
      selectEdge
    )
    applyFaultMarkersToGraph(highlighted, faultedParents)
    return enrichGraphWithInspectMeta({ graph: highlighted, instance, executionMap, summaries })
  }, [
    executionMap,
    faultedParents,
    instance,
    laidOutGraph,
    selectEdge,
    selectedEdgeId,
    selectedNodeId,
    summaries,
  ])

  const displayGraph = React.useMemo(
    () => applyInspectViewAndHover({ graph, viewMode, hoverTarget }),
    [graph, hoverTarget, viewMode]
  )
  const story = React.useMemo(
    () => buildExecutionStory({ graph, summaries, instance, t }),
    [graph, instance, summaries, t]
  )
  const summary = React.useMemo(
    () => buildWorkflowExecutionSummary(graph, instance, t),
    [graph, instance, t]
  )
  const selectedGraphNode = React.useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId]
  )
  const selectedGraphEdge = React.useMemo(
    () => graph.edges.find((e) => e.id === selectedEdgeId) ?? null,
    [graph.edges, selectedEdgeId]
  )

  return { graph, displayGraph, story, summary, selectedGraphNode, selectedGraphEdge }
}

export function applyNodeSelectionHighlight(
  base: DeserializedWorkflowGraph,
  selectedNodeId: string | null,
  selectedEdgeId: string | null,
  onSelectEdge?: (edgeId: string) => void
): DeserializedWorkflowGraph {
  const cloned = cloneGraphForInspect(base)
  for (const node of cloned.nodes) {
    const active = node.id === selectedNodeId
    node.selected = active
    node.data.isHighlightedStep = active
  }
  for (const edge of cloned.edges) {
    edge.selected = edge.id === selectedEdgeId
    if (onSelectEdge && !edge.data?.isSequenceLink) {
      edge.data = { ...edge.data, onSelectEdge }
    }
  }
  return cloned
}

export function useInstanceSelectionState() {
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = React.useState<string | null>(null)

  const clearSelection = React.useCallback(() => {
    setSelectedNodeId(null)
    setSelectedEdgeId(null)
  }, [])
  const selectNode = React.useCallback((id: string | null) => {
    setSelectedNodeId(id)
    if (id) setSelectedEdgeId(null)
  }, [])
  const selectEdge = React.useCallback((id: string | null) => {
    setSelectedEdgeId(id)
    if (id) setSelectedNodeId(null)
  }, [])

  return { selectedNodeId, selectedEdgeId, clearSelection, selectNode, selectEdge }
}

export function useWorkflowInstanceSubflow(setSelectedNodeId: (id: string | null) => void) {
  const [subflowPath, setSubflowPath] = React.useState<SubflowPathSegment[]>([])

  const openSubflow = React.useCallback(
    (segment: SubflowPathSegment) => {
      setSubflowPath((prev) => [...prev, segment])
      setSelectedNodeId(null)
    },
    [setSelectedNodeId]
  )

  const navigateToSubflow = React.useCallback(
    (targetIndex: number) => {
      setSubflowPath((prev) => (targetIndex < 0 ? [] : prev.slice(0, targetIndex + 1)))
      setSelectedNodeId(null)
    },
    [setSelectedNodeId]
  )

  const setSubflowPathDirect = React.useCallback((path: SubflowPathSegment[]) => {
    setSubflowPath(path)
  }, [])

  const resolveEffectiveDefinition = React.useCallback(
    (
      definition: LinkedWorkflowDefinitionModel | null | undefined
    ): LinkedWorkflowDefinitionModel | null => {
      if (!definition) return null
      if (subflowPath.length === 0) return definition
      const subRoot = readContainerAtPath(definition.root, subflowPath)
      if (!subRoot) return definition
      return {
        ...definition,
        root: subRoot as LinkedWorkflowDefinitionModel["root"],
      }
    },
    [subflowPath]
  )

  return React.useMemo(
    () => ({
      subflowPath,
      openSubflow,
      navigateToSubflow,
      setSubflowPath: setSubflowPathDirect,
      resolveEffectiveDefinition,
    }),
    [navigateToSubflow, openSubflow, resolveEffectiveDefinition, setSubflowPathDirect, subflowPath]
  )
}
