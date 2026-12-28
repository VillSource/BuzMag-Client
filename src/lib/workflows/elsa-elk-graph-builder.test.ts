import { describe, expect, it } from "vitest"
import type { ElkExtendedEdge } from "elkjs"
import {
  buildElkGraphInput,
  computeOriginShift,
  extractElkEdgeRoutes,
  shiftEdgeRoute,
} from "@/lib/workflows/elsa-elk-graph-builder"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function makeNode(id: string, hasTarget = true, outPorts = ["Done"]): ElsaCanvasNode {
  return {
    id,
    type: "elsaActivity",
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.WriteLine" },
      label: id,
      subtitle: id,
      categoryVisual: {
        categoryLabel: "Flow",
        iconKey: "box",
        headerBgClass: "",
        iconTextClass: "",
        badgeClass: "",
      },
      hasTargetPort: hasTarget,
      outputPorts: outPorts.map((name) => ({ name, displayName: name })),
      canStartWorkflow: !hasTarget,
      readOnly: false,
    },
  }
}

describe("elsa-elk-graph-builder (black-box)", () => {
  it("buildElkGraphInput creates fixed ports and connects known port IDs with node-ID fallback", () => {
    const n1 = makeNode("a", false, ["True", "False"])
    const n2 = makeNode("b", true, ["Done"])
    const edges: ElsaCanvasEdge[] = [
      { id: "e1", source: "a", target: "b", sourceHandle: "True", targetHandle: "In" },
      { id: "e2", source: "a", target: "b", sourceHandle: "Unknown", targetHandle: "Missing" },
    ]
    const dims = new Map([
      ["a", { width: 200, height: 100 }],
      ["b", { width: 200, height: 100 }],
    ])
    const graph = buildElkGraphInput({
      orderedNodes: [n1, n2],
      orderedEdges: edges,
      dimensions: dims,
      direction: "LR",
    })
    expect(graph.layoutOptions?.["elk.direction"]).toBe("RIGHT")
    expect(graph.edges?.[0]).toEqual({
      id: "e1",
      sources: ["a::out::True"],
      targets: ["b::in::In"],
    })
    expect(graph.edges?.[1]).toEqual({
      id: "e2",
      sources: ["a"],
      targets: ["b"],
    })
  })

  it("extractElkEdgeRoutes rounds coordinates and skips edges without sections", () => {
    const routes = extractElkEdgeRoutes([
      {
        id: "e1",
        sources: ["a"],
        targets: ["b"],
        sections: [
          {
            id: "s1",
            startPoint: { x: 1.4, y: 2.6 },
            endPoint: { x: 10.2, y: 20.8 },
            bendPoints: [{ x: 5.5, y: 2.6 }],
          },
        ],
      } as ElkExtendedEdge,
      { id: "e2", sources: ["a"], targets: ["b"] },
    ])
    expect(routes.get("e1")).toEqual({
      source: { x: 1, y: 3 },
      target: { x: 10, y: 21 },
      bendPoints: [{ x: 6, y: 3 }],
    })
    expect(routes.has("e2")).toBe(false)
  })

  it("computeOriginShift and shiftEdgeRoute keep graphs inside margin 48", () => {
    expect(computeOriginShift(new Map())).toEqual({ x: 0, y: 0 })
    expect(computeOriginShift(new Map([["a", { x: 100, y: 100 }]]))).toEqual({ x: 0, y: 0 })
    expect(computeOriginShift(new Map([["a", { x: -10, y: 20 }]]))).toEqual({ x: 58, y: 28 })

    const route = {
      source: { x: 1, y: 2 },
      target: { x: 3, y: 4 },
      bendPoints: [{ x: 2, y: 2 }],
    }
    expect(shiftEdgeRoute(undefined, { x: 10, y: 10 })).toBeUndefined()
    expect(shiftEdgeRoute(route, { x: 0, y: 0 })).toBe(route)
    expect(shiftEdgeRoute(route, { x: 10, y: 20 })).toEqual({
      source: { x: 11, y: 22 },
      target: { x: 13, y: 24 },
      bendPoints: [{ x: 12, y: 22 }],
    })
  })
})
