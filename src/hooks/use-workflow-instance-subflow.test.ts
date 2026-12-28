import { describe, expect, it, vi } from "vitest"
import { applyNodeSelectionHighlight } from "@/hooks/use-workflow-instance-subflow"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

function makeGraph(): DeserializedWorkflowGraph {
  return {
    nodes: [
      {
        id: "n1",
        type: "elsaActivity",
        position: { x: 0, y: 0 },
        selected: false,
        data: { activity: { id: "n1", type: "Elsa.WriteLine" }, label: "N1" },
      } as unknown as ElsaCanvasNode,
      {
        id: "n2",
        type: "elsaActivity",
        position: { x: 100, y: 0 },
        selected: true,
        data: {
          activity: { id: "n2", type: "Elsa.WriteLine" },
          label: "N2",
          isHighlightedStep: true,
        },
      } as unknown as ElsaCanvasNode,
    ],
    edges: [
      {
        id: "e-normal",
        source: "n1",
        target: "n2",
        selected: false,
        data: { sourcePort: "Done" },
      } as unknown as ElsaCanvasEdge,
      {
        id: "e-seq",
        source: "n1",
        target: "n2",
        selected: true,
        data: { isSequenceLink: true },
      } as unknown as ElsaCanvasEdge,
    ],
    isEditableFlowchart: false,
    rootType: "Elsa.Flowchart",
    kind: "flowchart",
    layoutDirection: "LR",
  }
}

describe("applyNodeSelectionHighlight", () => {
  it("highlights only the selected node and edge and attaches onSelectEdge only to non-sequence edges", () => {
    const base = makeGraph()
    const onSelectEdge = vi.fn()

    const result = applyNodeSelectionHighlight(base, "n1", "e-normal", onSelectEdge)

    expect(result.nodes[0].selected).toBe(true)
    expect(result.nodes[0].data.isHighlightedStep).toBe(true)
    expect(result.nodes[1].selected).toBe(false)
    expect(result.nodes[1].data.isHighlightedStep).toBe(false)

    expect(result.edges[0].selected).toBe(true)
    expect(result.edges[0].data?.onSelectEdge).toBe(onSelectEdge)
    expect(result.edges[1].selected).toBe(false)
    expect(result.edges[1].data?.onSelectEdge).toBeUndefined()

    // Base graph must remain unmutated
    expect(base.nodes[0].selected).toBe(false)
    expect(base.nodes[1].selected).toBe(true)
    expect(base.edges[0].selected).toBe(false)
    expect(base.edges[0].data?.onSelectEdge).toBeUndefined()
  })

  it("clears all selections when selectedNodeId and selectedEdgeId are null", () => {
    const result = applyNodeSelectionHighlight(makeGraph(), null, null)
    expect(result.nodes.every((n) => !n.selected && !n.data.isHighlightedStep)).toBe(true)
    expect(result.edges.every((e) => !e.selected)).toBe(true)
  })

  it("does not throw DataCloneError when re-applied to a graph that already has onSelectEdge callbacks", () => {
    const onSelectEdge = vi.fn()
    const firstPass = applyNodeSelectionHighlight(makeGraph(), "n1", null, onSelectEdge)

    expect(() =>
      applyNodeSelectionHighlight(firstPass, "n2", "e-normal", onSelectEdge)
    ).not.toThrow()
  })
})
