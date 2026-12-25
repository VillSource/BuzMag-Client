import * as React from "react"
import {
  addEdge,
  type Connection,
  useEdgesState,
  useNodesState,
  type Viewport,
} from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { useStudioNodeCrud } from "@/hooks/use-workflow-studio-graph-crud"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import {
  useDecoratedStudioNodes,
  useWorkflowStudioSequenceActions,
} from "@/hooks/use-workflow-studio-kind-actions"
import { useWorkflowStudioStateActions } from "@/hooks/use-workflow-studio-state-actions"
import { computePairStats } from "@/hooks/use-workflow-studio-state-node-crud"
import {
  bindDeleteCallback,
  createConnectedEdge,
} from "@/lib/workflows/elsa-canvas-edges"
import { applyElkLayout } from "@/lib/workflows/elsa-elk-layout"
import {
  buildSequenceChainEdges,
  layoutSequenceNodes,
} from "@/lib/workflows/elsa-multi-kind"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaWorkflowKind,
  StudioInspectorTab,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

function useStudioAutoLayout(options: {
  activeKind: ElsaWorkflowKind
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  layoutDirection: WorkflowLayoutDirection
  history: ReturnType<typeof useWorkflowStudioHistory>
  setLayoutDirection: React.Dispatch<React.SetStateAction<WorkflowLayoutDirection>>
  setNodes: React.Dispatch<React.SetStateAction<ElsaCanvasNode[]>>
  setEdges: React.Dispatch<React.SetStateAction<ElsaCanvasEdge[]>>
  attachEdgeCallbacks: (edges: ElsaCanvasEdge[]) => ElsaCanvasEdge[]
}) {
  const {
    activeKind, nodes, edges, layoutDirection, history,
    setLayoutDirection, setNodes, setEdges, attachEdgeCallbacks,
  } = options
  const layoutReqIdRef = React.useRef(0)

  return React.useCallback(
    async (dir: WorkflowLayoutDirection = layoutDirection) => {
      history.recordSnapshot({ nodes, edges })
      setLayoutDirection(dir)
      if (activeKind === "sequence") {
        const laidOut = layoutSequenceNodes(nodes, dir)
        setNodes(laidOut)
        setEdges(buildSequenceChainEdges(laidOut))
        return
      }
      const reqId = layoutReqIdRef.current + 1
      layoutReqIdRef.current = reqId
      const laidOut = await applyElkLayout(nodes, edges, dir)
      if (layoutReqIdRef.current === reqId) {
        setNodes(laidOut.nodes)
        setEdges(attachEdgeCallbacks(laidOut.edges))
      }
    },
    [activeKind, attachEdgeCallbacks, edges, history, layoutDirection, nodes, setEdges, setLayoutDirection, setNodes]
  )
}

export function useWorkflowStudioGraph(options: {
  descriptorMap: Map<string, ActivityDescriptor>
  history: ReturnType<typeof useWorkflowStudioHistory>
  setInspectorTab: (tab: StudioInspectorTab) => void
}) {
  const { descriptorMap, history, setInspectorTab } = options
  const [nodes, setNodes, onNodesChange] = useNodesState<ElsaCanvasNode>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<ElsaCanvasEdge>([])
  const [viewport, setViewport] = React.useState<Viewport | undefined>()
  const [activeKind, setActiveKind] = React.useState<ElsaWorkflowKind>("flowchart")
  const [isEditableFlowchart, setIsEditableFlowchart] = React.useState(true)
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = React.useState<string | null>(null)
  const [layoutDirection, setLayoutDirection] = React.useState<WorkflowLayoutDirection>("LR")
  const [elkLayoutTick, setElkLayoutTick] = React.useState(0)
  const bumpElkLayoutTick = React.useCallback(() => setElkLayoutTick((t) => t + 1), [])

  const handleDeleteEdge = React.useCallback(
    (edgeId: string) => {
      history.recordSnapshot({ nodes, edges })
      setEdges((prev) => {
        const next = prev.filter((e) => e.id !== edgeId)
        return activeKind === "statemachine" ? computePairStats(next) : next
      })
      setSelectedEdgeId((cur) => (cur === edgeId ? null : cur))
    },
    [activeKind, edges, history, nodes, setEdges]
  )
  const attachEdgeCallbacks = React.useCallback(
    (rawEdges: ElsaCanvasEdge[]) => rawEdges.map((edge) => bindDeleteCallback(edge, handleDeleteEdge)),
    [handleDeleteEdge]
  )
  const seq = useWorkflowStudioSequenceActions({ nodes, edges, layoutDirection, history, setNodes, setEdges })
  const sm = useWorkflowStudioStateActions({
    nodes, edges, layoutDirection, descriptorMap, history, setNodes, setEdges,
    setSelectedNodeId, setSelectedEdgeId, setInspectorTab, onDeleteEdge: handleDeleteEdge,
  })
  const onConnect = React.useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || activeKind === "sequence") return
      if (activeKind === "statemachine") {
        sm.addTransitionBetween(connection.source, connection.target)
        return
      }
      const newEdge = createConnectedEdge(connection, nodes, handleDeleteEdge)
      if (!newEdge) return
      history.recordSnapshot({ nodes, edges })
      setEdges((eds) => addEdge(newEdge, eds))
    },
    [activeKind, edges, handleDeleteEdge, history, nodes, setEdges, sm]
  )
  const crud = useStudioNodeCrud({
    activeKind, nodes, edges, setNodes, setEdges, setSelectedNodeId,
    setSelectedEdgeId, setInspectorTab, descriptorMap, isEditableFlowchart,
    layoutDirection, history, seq, sm,
  })
  const handleAddTransitionFrom = React.useCallback(
    (stateId: string) => {
      const target = nodes.find((n) => n.id !== stateId) ?? nodes[0]
      if (target) sm.addTransitionBetween(stateId, target.id)
    },
    [nodes, sm]
  )
  const handleInsertAfter = React.useCallback(
    (nodeId: string) => seq.setInsertAfterNodeId((cur) => (cur === nodeId ? null : nodeId)),
    [seq]
  )
  const decoratedNodes = useDecoratedStudioNodes({
    nodes, edges, activeKind, onMoveStep: seq.moveSequenceStep,
    onInsertAfter: handleInsertAfter, onCloneNode: crud.cloneSelectedNode,
    onDeleteNode: crud.deleteSelectedNode, onSetInitial: sm.setInitialState,
    onAddTransitionFrom: handleAddTransitionFrom,
  })
  const runAutoLayout = useStudioAutoLayout({
    activeKind, nodes, edges, layoutDirection, history,
    setLayoutDirection, setNodes, setEdges, attachEdgeCallbacks,
  })

  return {
    nodes: decoratedNodes, rawNodes: nodes, setNodes, edges, setEdges, viewport, setViewport,
    activeKind, setActiveKind, isEditableFlowchart, setIsEditableFlowchart, selectedNodeId,
    setSelectedNodeId, selectedEdgeId, setSelectedEdgeId, layoutDirection, setLayoutDirection,
    elkLayoutTick, bumpElkLayoutTick,
    attachEdgeCallbacks, onNodesChange, onEdgesChange, onConnect, ...crud, seq, sm, runAutoLayout,
  }
}
