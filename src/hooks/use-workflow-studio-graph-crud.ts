import * as React from "react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import type { useWorkflowStudioSequenceActions } from "@/hooks/use-workflow-studio-kind-actions"
import type { useWorkflowStudioStateActions } from "@/hooks/use-workflow-studio-state-actions"
import { orientNode } from "@/lib/workflows/elsa-elk-layout"
import {
  buildCanvasNode,
  instantiateActivityNode,
} from "@/lib/workflows/elsa-flowchart-codec"
import { cloneActivityJson } from "@/lib/workflows/elsa-multi-kind"
import type {
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaWorkflowKind,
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
  if (node.type === "elsaState") {
    const nextAct = updater(node.data.activity)
    return {
      ...node,
      data: { ...node.data, activity: nextAct, label: nextAct.name?.trim() || node.id },
    }
  }
  const rebuilt = buildCanvasNode({
    activity: updater(node.data.activity),
    descriptorMap: options.descriptorMap,
    readOnly: options.readOnly,
    fallbackPosition: node.position,
    nodeType: node.type,
  })
  return {
    ...rebuilt,
    position: node.position,
    selected: node.selected,
    sourcePosition: node.sourcePosition,
    targetPosition: node.targetPosition,
  }
}

function insertAtSequenceAnchor(
  nodes: ElsaCanvasNode[],
  created: ElsaCanvasNode,
  anchorId: string | null
): ElsaCanvasNode[] {
  if (!anchorId) return [...nodes, created]
  const idx = nodes.findIndex((n) => n.id === anchorId)
  if (idx < 0) return [...nodes, created]
  const copy = [...nodes]
  copy.splice(idx + 1, 0, created)
  return copy
}

export interface StudioNodeCrudParams {
  activeKind: ElsaWorkflowKind
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  setNodes: React.Dispatch<React.SetStateAction<ElsaCanvasNode[]>>
  setEdges: React.Dispatch<React.SetStateAction<ElsaCanvasEdge[]>>
  setSelectedNodeId: React.Dispatch<React.SetStateAction<string | null>>
  setSelectedEdgeId: React.Dispatch<React.SetStateAction<string | null>>
  setInspectorTab: (tab: StudioInspectorTab) => void
  descriptorMap: Map<string, ActivityDescriptor>
  isEditableFlowchart: boolean
  layoutDirection: WorkflowLayoutDirection
  history: ReturnType<typeof useWorkflowStudioHistory>
  seq: ReturnType<typeof useWorkflowStudioSequenceActions>
  sm: ReturnType<typeof useWorkflowStudioStateActions>
}

export function useStudioNodeCrud(p: StudioNodeCrudParams) {
  const addActivityNode = React.useCallback(
    (descriptor: ActivityDescriptor, position?: { x: number; y: number }) => {
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      const fallback = { x: 160 + (p.nodes.length % 3) * 280, y: 140 + Math.floor(p.nodes.length / 3) * 150 }
      const created = instantiateActivityNode({
        descriptor,
        position: position ?? fallback,
        existingIds: new Set(p.nodes.map((n) => n.id)),
        descriptorMap: p.descriptorMap,
      })
      if (p.activeKind === "sequence") {
        const seqNode: ElsaCanvasNode = { ...created, type: "elsaSequenceStep" }
        p.seq.commitSequenceNodes(insertAtSequenceAnchor(p.nodes, seqNode, p.seq.insertAfterNodeId))
        p.seq.setInsertAfterNodeId(p.seq.insertAfterNodeId ? seqNode.id : null)
      } else {
        p.setNodes((prev) => [...prev, orientNode(created, p.layoutDirection)])
      }
      p.setSelectedEdgeId(null)
      p.setSelectedNodeId(created.id)
      p.setInspectorTab("node")
    },
    [p]
  )

  const updateNodeActivity = React.useCallback(
    (nodeId: string, updater: (prev: ElsaActivityJson) => ElsaActivityJson) => {
      p.history.markDirty()
      const opts = { descriptorMap: p.descriptorMap, readOnly: !p.isEditableFlowchart }
      p.setNodes((prev) => prev.map((node) => rebuildUpdatedNode(node, nodeId, updater, opts)))
    },
    [p]
  )

  const cloneSelectedNode = React.useCallback(
    (nodeId: string) => {
      if (p.activeKind === "statemachine") {
        p.sm.cloneStateNode(nodeId)
        return
      }
      const target = p.nodes.find((n) => n.id === nodeId)
      if (!target) return
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      const cloned = buildCanvasNode({
        activity: cloneActivityJson(target.data.activity, new Set(p.nodes.map((n) => n.id))),
        descriptorMap: p.descriptorMap,
        readOnly: !p.isEditableFlowchart,
        fallbackPosition: { x: target.position.x + 40, y: target.position.y + 40 },
        nodeType: target.type,
      })
      if (p.activeKind === "sequence") {
        const idx = p.nodes.findIndex((n) => n.id === nodeId)
        const next = [...p.nodes]
        next.splice(idx + 1, 0, cloned)
        p.seq.commitSequenceNodes(next)
      } else {
        p.setNodes((prev) => [...prev, { ...cloned, sourcePosition: target.sourcePosition, targetPosition: target.targetPosition }])
      }
      p.setSelectedEdgeId(null)
      p.setSelectedNodeId(cloned.id)
      p.setInspectorTab("node")
    },
    [p]
  )

  const deleteSelectedNode = React.useCallback(
    (nodeId: string) => {
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      const nextNodes = p.nodes.filter((n) => n.id !== nodeId)
      if (p.activeKind === "sequence") {
        p.seq.commitSequenceNodes(nextNodes)
        if (p.seq.insertAfterNodeId === nodeId) p.seq.setInsertAfterNodeId(null)
      } else {
        p.setNodes(nextNodes)
        p.setEdges((prev) => prev.filter((e) => e.source !== nodeId && e.target !== nodeId))
      }
      p.setSelectedNodeId((cur) => (cur === nodeId ? null : cur))
      p.setInspectorTab("properties")
    },
    [p]
  )

  return { addActivityNode, updateNodeActivity, cloneSelectedNode, deleteSelectedNode }
}
