import * as React from "react"
import {
  addEdge,
  type Connection,
  useEdgesState,
  useNodesState,
  type Viewport,
} from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import {
  bindDeleteCallback,
  createConnectedEdge,
} from "@/lib/workflows/elsa-canvas-edges"
import { applyElkLayout, orientNode } from "@/lib/workflows/elsa-elk-layout"
import {
  buildCanvasNode,
  instantiateActivityNode,
} from "@/lib/workflows/elsa-flowchart-codec"
import { cloneActivityJson } from "@/lib/workflows/elsa-multi-kind"
import type {
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  StudioInspectorTab,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

function rebuildUpdatedNode(
  node: ElsaCanvasNode,
  targetNodeId: string,
  updater: (prev: ElsaActivityJson) => ElsaActivityJson,
  options: { descriptorMap: Map<string, ActivityDescriptor>; readOnly: boolean }
): ElsaCanvasNode {
  if (node.id !== targetNodeId) return node
  const rebuilt = buildCanvasNode({
    activity: updater(node.data.activity),
    descriptorMap: options.descriptorMap,
    readOnly: options.readOnly,
    fallbackPosition: node.position,
  })
  rebuilt.position = node.position
  rebuilt.selected = node.selected
  rebuilt.sourcePosition = node.sourcePosition
  rebuilt.targetPosition = node.targetPosition
  return rebuilt
}

function createClonedNode(
  target: ElsaCanvasNode,
  nodes: ElsaCanvasNode[],
  descriptorMap: Map<string, ActivityDescriptor>,
  readOnly: boolean
): ElsaCanvasNode {
  return {
    ...buildCanvasNode({
      activity: cloneActivityJson(
        target.data.activity,
        new Set(nodes.map((n) => n.id))
      ),
      descriptorMap,
      readOnly,
      fallbackPosition: { x: target.position.x + 40, y: target.position.y + 40 },
    }),
    sourcePosition: target.sourcePosition,
    targetPosition: target.targetPosition,
  }
}

function useStudioNodeCrud(params: {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  setNodes: React.Dispatch<React.SetStateAction<ElsaCanvasNode[]>>
  setEdges: React.Dispatch<React.SetStateAction<ElsaCanvasEdge[]>>
  setSelectedNodeId: React.Dispatch<React.SetStateAction<string | null>>
  setInspectorTab: (tab: StudioInspectorTab) => void
  descriptorMap: Map<string, ActivityDescriptor>
  isEditableFlowchart: boolean
  layoutDirection: WorkflowLayoutDirection
  history: ReturnType<typeof useWorkflowStudioHistory>
}) {
  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    setSelectedNodeId,
    setInspectorTab,
    descriptorMap,
    isEditableFlowchart,
    layoutDirection,
    history,
  } = params

  const addActivityNode = React.useCallback(
    (descriptor: ActivityDescriptor, position?: { x: number; y: number }) => {
      history.recordSnapshot({ nodes, edges })
      const fallback = {
        x: 160 + (nodes.length % 3) * 280,
        y: 140 + Math.floor(nodes.length / 3) * 150,
      }
      const created = instantiateActivityNode({
        descriptor,
        position: position ?? fallback,
        existingIds: new Set(nodes.map((n) => n.id)),
        descriptorMap,
      })
      setNodes((prev) => [...prev, orientNode(created, layoutDirection)])
      setSelectedNodeId(created.id)
      setInspectorTab("node")
    },
    [descriptorMap, edges, history, layoutDirection, nodes, setInspectorTab, setNodes, setSelectedNodeId]
  )

  const updateNodeActivity = React.useCallback(
    (nodeId: string, updater: (prev: ElsaActivityJson) => ElsaActivityJson) => {
      history.markDirty()
      const opts = { descriptorMap, readOnly: !isEditableFlowchart }
      setNodes((prev) =>
        prev.map((node) => rebuildUpdatedNode(node, nodeId, updater, opts))
      )
    },
    [descriptorMap, history, isEditableFlowchart, setNodes]
  )

  const cloneSelectedNode = React.useCallback(
    (nodeId: string) => {
      const target = nodes.find((n) => n.id === nodeId)
      if (!target) return
      history.recordSnapshot({ nodes, edges })
      const cloned = createClonedNode(
        target,
        nodes,
        descriptorMap,
        !isEditableFlowchart
      )
      setNodes((prev) => [...prev, cloned])
      setSelectedNodeId(cloned.id)
      setInspectorTab("node")
    },
    [descriptorMap, edges, history, isEditableFlowchart, nodes, setInspectorTab, setNodes, setSelectedNodeId]
  )

  const deleteSelectedNode = React.useCallback(
    (nodeId: string) => {
      history.recordSnapshot({ nodes, edges })
      setNodes((prev) => prev.filter((n) => n.id !== nodeId))
      setEdges((prev) =>
        prev.filter((e) => e.source !== nodeId && e.target !== nodeId)
      )
      setSelectedNodeId((cur) => (cur === nodeId ? null : cur))
      setInspectorTab("properties")
    },
    [edges, history, nodes, setEdges, setInspectorTab, setNodes, setSelectedNodeId]
  )

  return { addActivityNode, updateNodeActivity, cloneSelectedNode, deleteSelectedNode }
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
  const [isEditableFlowchart, setIsEditableFlowchart] = React.useState(true)
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null)
  const [layoutDirection, setLayoutDirection] = React.useState<WorkflowLayoutDirection>("LR")

  const handleDeleteEdge = React.useCallback(
    (edgeId: string) => {
      history.recordSnapshot({ nodes, edges })
      setEdges((prev) => prev.filter((e) => e.id !== edgeId))
    },
    [edges, history, nodes, setEdges]
  )

  const attachEdgeCallbacks = React.useCallback(
    (rawEdges: ElsaCanvasEdge[]) =>
      rawEdges.map((edge) => bindDeleteCallback(edge, handleDeleteEdge)),
    [handleDeleteEdge]
  )

  const onConnect = React.useCallback(
    (connection: Connection) => {
      const newEdge = createConnectedEdge(connection, nodes, handleDeleteEdge)
      if (!newEdge) return
      history.recordSnapshot({ nodes, edges })
      setEdges((eds) => addEdge(newEdge, eds))
    },
    [edges, handleDeleteEdge, history, nodes, setEdges]
  )

  const crud = useStudioNodeCrud({
    nodes,
    edges,
    setNodes,
    setEdges,
    setSelectedNodeId,
    setInspectorTab,
    descriptorMap,
    isEditableFlowchart,
    layoutDirection,
    history,
  })

  const layoutReqIdRef = React.useRef(0)

  const runAutoLayout = React.useCallback(
    async (dir: WorkflowLayoutDirection = layoutDirection) => {
      const reqId = layoutReqIdRef.current + 1
      layoutReqIdRef.current = reqId
      history.recordSnapshot({ nodes, edges })
      setLayoutDirection(dir)
      const laidOut = await applyElkLayout(nodes, edges, dir)
      if (layoutReqIdRef.current === reqId) {
        setNodes(laidOut.nodes)
        setEdges(attachEdgeCallbacks(laidOut.edges))
      }
    },
    [attachEdgeCallbacks, edges, history, layoutDirection, nodes, setEdges, setNodes]
  )

  return {
    nodes,
    setNodes,
    edges,
    setEdges,
    viewport,
    setViewport,
    isEditableFlowchart,
    setIsEditableFlowchart,
    selectedNodeId,
    setSelectedNodeId,
    layoutDirection,
    setLayoutDirection,
    attachEdgeCallbacks,
    onNodesChange,
    onEdgesChange,
    onConnect,
    ...crud,
    runAutoLayout,
  }
}
