import * as React from "react"
import i18n from "@/lib/i18n"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import { orientNode } from "@/lib/workflows/elsa-elk-layout"
import { createStateJson, makeUniqueId, stripTrailingDigits } from "@/lib/workflows/elsa-multi-kind"
import { resolveCategoryVisual } from "@/lib/workflows/elsa-port-resolver"
import type {
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  StudioInspectorTab,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export interface StateMachineActionsParams {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  layoutDirection: WorkflowLayoutDirection
  descriptorMap: Map<string, ActivityDescriptor>
  history: ReturnType<typeof useWorkflowStudioHistory>
  setNodes: React.Dispatch<React.SetStateAction<ElsaCanvasNode[]>>
  setEdges: React.Dispatch<React.SetStateAction<ElsaCanvasEdge[]>>
  setSelectedNodeId: React.Dispatch<React.SetStateAction<string | null>>
  setSelectedEdgeId: React.Dispatch<React.SetStateAction<string | null>>
  setInspectorTab: (tab: StudioInspectorTab) => void
  onDeleteEdge: (edgeId: string) => void
}

export function computePairStats(edges: ElsaCanvasEdge[]) {
  const counts = new Map<string, number>()
  for (const edge of edges) {
    const key = JSON.stringify([edge.source, edge.target])
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const seen = new Map<string, number>()
  return edges.map((edge) => {
    const key = JSON.stringify([edge.source, edge.target])
    const idx = seen.get(key) ?? 0
    seen.set(key, idx + 1)
    return {
      ...edge,
      data: { ...edge.data, portIndex: idx, portCount: counts.get(key) ?? 1 },
    }
  })
}

export function buildStateNode(options: {
  name: string
  position: { x: number; y: number }
  isInitial: boolean
  descriptor?: ActivityDescriptor
  layoutDirection: WorkflowLayoutDirection
  entry?: ElsaActivityJson | null
  exit?: ElsaActivityJson | null
}): ElsaCanvasNode {
  const { name, position, isInitial, descriptor, layoutDirection, entry, exit } = options
  const pos = { x: Math.round(position.x), y: Math.round(position.y) }
  const node: ElsaCanvasNode = {
    id: name,
    type: "elsaState",
    position: pos,
    data: {
      activity: {
        id: name,
        name,
        type: "Elsa.State",
        entry: entry ?? null,
        exit: exit ?? null,
        metadata: { designer: { position: pos } },
      },
      descriptor,
      label: name,
      subtitle: "Elsa.State",
      categoryVisual: resolveCategoryVisual("Flow", "Task"),
      hasTargetPort: true,
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: isInitial,
      readOnly: false,
      stateMeta: { isInitial, isFinal: true, outboundCount: 0 },
    },
  }
  return orientNode(node, layoutDirection)
}

function applyRenameToNodes(nodes: ElsaCanvasNode[], oldId: string, nextName: string) {
  return nodes.map((node) => {
    if (node.id !== oldId) return node
    return {
      ...node,
      id: nextName,
      data: {
        ...node.data,
        label: nextName,
        activity: { ...node.data.activity, id: nextName, name: nextName },
      },
    }
  })
}

function applyRenameToEdges(edges: ElsaCanvasEdge[], oldId: string, nextName: string) {
  return edges.map((edge) => {
    const source = edge.source === oldId ? nextName : edge.source
    const target = edge.target === oldId ? nextName : edge.target
    const prevTr = edge.data?.transition
    const transition = prevTr ? { ...prevTr, from: source, to: target } : prevTr
    return { ...edge, source, target, data: { ...edge.data, transition } }
  })
}

export function useStateNodeCrud(p: StateMachineActionsParams) {
  const addStateNode = React.useCallback(
    (position?: { x: number; y: number }) => {
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      const fallback = {
        x: 120 + (p.nodes.length % 3) * 340,
        y: 120 + Math.floor(p.nodes.length / 3) * 190,
      }
      const created = createStateJson(new Set(p.nodes.map((n) => n.id)), position ?? fallback)
      const node = buildStateNode({
        name: created.name,
        position: position ?? fallback,
        isInitial: p.nodes.length === 0,
        descriptor: p.descriptorMap.get("Elsa.State"),
        layoutDirection: p.layoutDirection,
      })
      p.setNodes((prev) => [...prev, node])
      p.setSelectedEdgeId(null)
      p.setSelectedNodeId(node.id)
      p.setInspectorTab("node")
    },
    [p]
  )

  const setInitialState = React.useCallback(
    (stateId: string) => {
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      p.setNodes((prev) =>
        prev.map((node) => {
          const isInitial = node.id === stateId
          const prevMeta = node.data.stateMeta
          return {
            ...node,
            data: {
              ...node.data,
              canStartWorkflow: isInitial,
              stateMeta: {
                isInitial,
                isFinal: prevMeta?.isFinal ?? true,
                outboundCount: prevMeta?.outboundCount ?? 0,
              },
            },
          }
        })
      )
    },
    [p]
  )

  const cloneStateNode = React.useCallback(
    (stateId: string) => {
      const target = p.nodes.find((n) => n.id === stateId)
      if (!target) return
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      const nextName = makeUniqueId(
        stripTrailingDigits(stateId) || "State",
        new Set(p.nodes.map((n) => n.id))
      )
      const cloned = buildStateNode({
        name: nextName,
        position: { x: target.position.x + 48, y: target.position.y + 48 },
        isInitial: false,
        descriptor: p.descriptorMap.get("Elsa.State"),
        layoutDirection: p.layoutDirection,
        entry: target.data.activity.entry
          ? structuredClone(target.data.activity.entry as ElsaActivityJson)
          : null,
        exit: target.data.activity.exit
          ? structuredClone(target.data.activity.exit as ElsaActivityJson)
          : null,
      })
      p.setNodes((prev) => [...prev, cloned])
      p.setSelectedEdgeId(null)
      p.setSelectedNodeId(cloned.id)
      p.setInspectorTab("node")
    },
    [p]
  )

  const renameStateNode = React.useCallback(
    (oldId: string, rawNextName: string): string | null => {
      const nextName = rawNextName.trim()
      if (!nextName) return i18n.t("workflowsUi.studio.stateValidation.emptyName")
      if (nextName === oldId) return null
      if (p.nodes.some((n) => n.id === nextName)) {
        return i18n.t("workflowsUi.studio.stateValidation.duplicateName", { name: nextName })
      }
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      p.setNodes((prev) => applyRenameToNodes(prev, oldId, nextName))
      p.setEdges((prev) => applyRenameToEdges(prev, oldId, nextName))
      p.setSelectedNodeId((cur) => (cur === oldId ? nextName : cur))
      return null
    },
    [p]
  )

  return { addStateNode, setInitialState, cloneStateNode, renameStateNode }
}
