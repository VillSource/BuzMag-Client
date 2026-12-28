import * as React from "react"
import { applyElkLayout } from "@/lib/workflows/elsa-elk-layout"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export function scheduleElkHydration(options: {
  parsed: DeserializedWorkflowGraph
  setNodes: React.Dispatch<React.SetStateAction<ElsaCanvasNode[]>>
  setEdges: React.Dispatch<React.SetStateAction<ElsaCanvasEdge[]>>
  attachEdgeCallbacks: (edges: ElsaCanvasEdge[]) => ElsaCanvasEdge[]
  onLayoutComplete?: () => void
}): (() => void) | undefined {
  const { parsed, setNodes, setEdges, attachEdgeCallbacks, onLayoutComplete } = options
  if (!parsed.needsAutoLayout || parsed.nodes.length === 0) return undefined
  let cancelled = false
  void applyElkLayout(parsed.nodes, parsed.edges, parsed.layoutDirection).then(
    (laidOut) => {
      if (cancelled) return
      setNodes(laidOut.nodes)
      setEdges(attachEdgeCallbacks(laidOut.edges))
      onLayoutComplete?.()
    },
    () => {
      // Retain the existing graph if ELK cannot lay it out.
    }
  )
  return () => {
    cancelled = true
  }
}

export function useElkLaidOutGraph(
  base: DeserializedWorkflowGraph,
  layoutOverride: WorkflowLayoutDirection | null
): DeserializedWorkflowGraph {
  const effectiveDirection = layoutOverride ?? base.layoutDirection
  const shouldRunElk = Boolean(
    base.nodes.length > 0 &&
    (base.needsAutoLayout || (layoutOverride && layoutOverride !== base.layoutDirection))
  )
  const layoutKey = `${effectiveDirection}:${base.nodes.map((n) => n.id).join(",")}:${base.edges.map((e) => e.id).join(",")}`
  const [elkState, setElkState] = React.useState<{
    key: string
    nodes: ElsaCanvasNode[]
    edges: ElsaCanvasEdge[]
  } | null>(null)

  React.useEffect(() => {
    if (!shouldRunElk) return
    let cancelled = false
    void applyElkLayout(base.nodes, base.edges, effectiveDirection).then(
      (laidOut) => {
        if (!cancelled) {
          setElkState({ key: layoutKey, nodes: laidOut.nodes, edges: laidOut.edges })
        }
      },
      () => {
        // Keep rendering the base graph when the layout fails.
      }
    )
    return () => {
      cancelled = true
    }
  }, [base.edges, base.nodes, effectiveDirection, layoutKey, shouldRunElk])

  if (!shouldRunElk || elkState?.key !== layoutKey) {
    return { ...base, layoutDirection: effectiveDirection }
  }
  return {
    ...base,
    layoutDirection: effectiveDirection,
    nodes: elkState.nodes,
    edges: elkState.edges,
  }
}
