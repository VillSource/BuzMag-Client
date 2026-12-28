import { describe, expect, it } from "vitest"
import { Position } from "@xyflow/react"
import {
  computeOrphanPositions,
  normalizeLayoutOrigin,
  orderConnectedGraph,
  resolveNodeDimensions,
  snapToGrid,
} from "@/lib/workflows/elsa-layout-helpers"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function makeNode(
  id: string,
  overrides: Partial<ElsaCanvasNode> = {},
  outPorts = ["Done"],
  canStart = false
): ElsaCanvasNode {
  return {
    id,
    type: "elsaActivity",
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.Step" },
      label: id,
      subtitle: id,
      categoryVisual: {
        categoryLabel: "Flow",
        iconKey: "box",
        headerBgClass: "",
        iconTextClass: "",
        badgeClass: "",
      },
      hasTargetPort: !canStart,
      outputPorts: outPorts.map((name) => ({ name, displayName: name })),
      canStartWorkflow: canStart,
      readOnly: false,
    },
    ...overrides,
  }
}

describe("elsa-layout-helpers (black-box)", () => {
  it("snapToGrid rounds to nearest 16px increment", () => {
    expect(snapToGrid(0)).toBe(0)
    expect(snapToGrid(7)).toBe(0)
    expect(snapToGrid(8)).toBe(16)
    expect(snapToGrid(25)).toBe(32)
  })

  it("resolveNodeDimensions uses aligned measurements, fixed type sizes, or estimates", () => {
    expect(
      resolveNodeDimensions(
        makeNode("a", {
          sourcePosition: Position.Right,
          measured: { width: 200.2, height: 100.7 },
        }),
        "LR"
      )
    ).toEqual({ width: 201, height: 101 })

    // Misaligned measured dimensions ignored
    expect(resolveNodeDimensions(makeNode("b", { type: "elsaSequenceStep" }), "LR")).toEqual({
      width: 296,
      height: 98,
    })
    expect(resolveNodeDimensions(makeNode("c", { type: "elsaState" }), "TB")).toEqual({
      width: 276,
      height: 136,
    })

    const multiPort = makeNode("d", {}, ["A", "B", "C", "D"])
    expect(resolveNodeDimensions(multiPort, "LR").height).toBe(88 + 2 * 24)
    expect(resolveNodeDimensions(multiPort, "TB").height).toBe(88 + 28)
  })

  it("orderConnectedGraph prioritizes start roots, respects port order, and handles cycles", () => {
    const start = makeNode("start", {}, ["True", "False"], true)
    const t = makeNode("t")
    const f = makeNode("f")
    const cyc1 = makeNode("c1")
    const cyc2 = makeNode("c2")
    const edges: ElsaCanvasEdge[] = [
      { id: "e-f", source: "start", target: "f", sourceHandle: "False" },
      { id: "e-t", source: "start", target: "t", sourceHandle: "True" },
      { id: "ec1", source: "c1", target: "c2" },
      { id: "ec2", source: "c2", target: "c1" },
    ]
    const { orderedNodes, orderedEdges } = orderConnectedGraph([cyc1, f, t, start, cyc2], edges)
    expect(orderedNodes.map((n) => n.id)).toEqual(["start", "t", "f", "c1", "c2"])
    expect(orderedEdges.slice(0, 2).map((e) => e.id)).toEqual(["e-t", "e-f"])
  })

  it("computeOrphanPositions places orphans below connected graph in LR and right in TB", () => {
    const o1 = makeNode("o1")
    const dims = new Map([
      ["c", { width: 200, height: 100 }],
      ["o1", { width: 200, height: 100 }],
    ])
    const connected = new Map([["c", { x: 48, y: 48 }]])

    const lr = computeOrphanPositions({
      orphans: [o1],
      dimensions: dims,
      connectedPositions: connected,
      direction: "LR",
    })
    expect(lr.get("o1")).toEqual({ x: 48, y: 240 })

    const tb = computeOrphanPositions({
      orphans: [o1],
      dimensions: dims,
      connectedPositions: connected,
      direction: "TB",
    })
    expect(tb.get("o1")).toEqual({ x: 352, y: 48 })

    expect(
      computeOrphanPositions({
        orphans: [],
        dimensions: dims,
        connectedPositions: connected,
        direction: "LR",
      }).size
    ).toBe(0)
  })

  it("normalizeLayoutOrigin shifts only when min coords fall below margin 48", () => {
    const alreadyOk = new Map([["a", { x: 64, y: 64 }]])
    expect(normalizeLayoutOrigin(alreadyOk)).toBe(alreadyOk)

    const shifted = normalizeLayoutOrigin(new Map([["a", { x: 0, y: 20 }]]))
    expect(shifted.get("a")).toEqual({ x: 48, y: 48 })
  })
})
