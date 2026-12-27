import * as React from "react"
import {
  computePairStats,
  type StateMachineActionsParams,
  useStateNodeCrud,
} from "@/hooks/use-workflow-studio-state-node-crud"
import { bindDeleteCallback } from "@/lib/workflows/elsa-canvas-edges"
import {
  createTransitionJson,
  formatTransitionLabel,
} from "@/lib/workflows/elsa-multi-kind"
import { buildStateTransitionEdge } from "@/lib/workflows/elsa-statemachine-codec"
import type { ElsaStateMachineTransitionJson } from "@/lib/workflows/workflow-types"

function useStateTransitionCrud(p: StateMachineActionsParams) {
  const addTransitionBetween = React.useCallback(
    (fromId: string, toId: string) => {
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      const existingNames = new Set(
        p.edges.map((e) => e.data?.transition?.name || "").filter(Boolean)
      )
      const transition = createTransitionJson({
        from: fromId,
        to: toId,
        existingNames,
      })
      const edgeName = transition.name ?? `${fromId}->${toId}`
      const edgeId = `sm-edge:${p.edges.length}:${edgeName}`
      const rawEdge = buildStateTransitionEdge({
        edgeId,
        transition,
        pairIndex: 0,
        pairCount: 1,
        readOnly: false,
      })
      const bound = bindDeleteCallback(rawEdge, p.onDeleteEdge)
      p.setEdges((prev) => computePairStats([...prev, bound]))
      p.setSelectedNodeId(null)
      p.setSelectedEdgeId(edgeId)
      p.setInspectorTab("node")
      return edgeId
    },
    [p]
  )

  const updateTransitionEdge = React.useCallback(
    (
      edgeId: string,
      updater: (prev: ElsaStateMachineTransitionJson) => ElsaStateMachineTransitionJson
    ) => {
      p.history.markDirty()
      p.setEdges((prev) =>
        computePairStats(
          prev.map((edge) => {
            if (edge.id !== edgeId) return edge
            const base: ElsaStateMachineTransitionJson = edge.data?.transition ?? {
              from: edge.source,
              to: edge.target,
            }
            const next = updater(base)
            return {
              ...edge,
              source: next.from,
              target: next.to,
              data: {
                ...edge.data,
                transition: next,
                portLabel: formatTransitionLabel(next),
                showPortLabel: true,
                hasTrigger: Boolean(next.trigger),
                hasCondition: Boolean(next.condition),
                hasAction: Boolean(next.action),
              },
            }
          })
        )
      )
    },
    [p]
  )

  const reorderOutboundTransition = React.useCallback(
    (fromId: string, edgeId: string, direction: "up" | "down") => {
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      p.setEdges((prev) => {
        const indices = prev
          .map((e, idx) => (e.source === fromId ? idx : -1))
          .filter((idx) => idx >= 0)
        const pos = indices.findIndex((idx) => prev[idx].id === edgeId)
        const targetPos = direction === "up" ? pos - 1 : pos + 1
        if (pos < 0 || targetPos < 0 || targetPos >= indices.length) return prev
        const next = [...prev]
        const a = indices[pos]
        const b = indices[targetPos]
        ;[next[a], next[b]] = [next[b], next[a]]
        return next
      })
    },
    [p]
  )

  return { addTransitionBetween, updateTransitionEdge, reorderOutboundTransition }
}

export function useWorkflowStudioStateActions(p: StateMachineActionsParams) {
  const nodeCrud = useStateNodeCrud(p)
  const transitionCrud = useStateTransitionCrud(p)
  return { ...nodeCrud, ...transitionCrud }
}
