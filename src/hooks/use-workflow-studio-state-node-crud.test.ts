import { Position } from "@xyflow/react"
import { describe, expect, it } from "vitest"
import { buildStateNode, computePairStats } from "@/hooks/use-workflow-studio-state-node-crud"
import type { ElsaCanvasEdge } from "@/lib/workflows/workflow-types"

function makeEdge(
  id: string,
  source: string,
  target: string,
  data?: Record<string, unknown>
): ElsaCanvasEdge {
  return { id, source, target, data } as ElsaCanvasEdge
}

describe("computePairStats", () => {
  it("returns an empty array for empty edges", () => {
    expect(computePairStats([])).toEqual([])
  })

  it("indexes parallel edges per directed source-target pair and treats reverse pairs distinctly", () => {
    const edges = [
      makeEdge("e1", "A", "B", { label: "first" }),
      makeEdge("e2", "B", "A"),
      makeEdge("e3", "A", "B"),
      makeEdge("e4", "A", "A"),
      makeEdge("e5", "A", "A"),
    ]
    const result = computePairStats(edges)

    expect(result.map((e) => ({ id: e.id, i: e.data?.portIndex, c: e.data?.portCount }))).toEqual([
      { id: "e1", i: 0, c: 2 },
      { id: "e2", i: 0, c: 1 },
      { id: "e3", i: 1, c: 2 },
      { id: "e4", i: 0, c: 2 },
      { id: "e5", i: 1, c: 2 },
    ])
    expect(result[0].data?.label).toBe("first")
    expect(edges[0].data?.portIndex).toBeUndefined()
  })

  it("does not collide pair keys when node IDs contain '->'", () => {
    const edges = [makeEdge("e1", "A->B", "C"), makeEdge("e2", "A", "B->C")]
    const result = computePairStats(edges)

    expect(result[0].data?.portCount).toBe(1)
    expect(result[0].data?.portIndex).toBe(0)
    expect(result[1].data?.portCount).toBe(1)
    expect(result[1].data?.portIndex).toBe(0)
  })
})

describe("buildStateNode", () => {
  it("rounds fractional positions, sets initial flag, defaults entry/exit to null, and orients LR", () => {
    const node = buildStateNode({
      name: "Pending",
      position: { x: 10.6, y: 20.4 },
      isInitial: true,
      layoutDirection: "LR",
    })

    expect(node.id).toBe("Pending")
    expect(node.type).toBe("elsaState")
    expect(node.position).toEqual({ x: 11, y: 20 })
    expect(node.data.label).toBe("Pending")
    expect(node.data.canStartWorkflow).toBe(true)
    expect(node.data.stateMeta).toEqual({
      isInitial: true,
      isFinal: true,
      outboundCount: 0,
    })
    expect(node.data.activity.entry).toBeNull()
    expect(node.data.activity.exit).toBeNull()
    expect(node.targetPosition).toBe(Position.Left)
    expect(node.sourcePosition).toBe(Position.Right)
  })

  it("orients TB handles and preserves entry/exit activities", () => {
    const entry = { id: "entry-1", type: "Elsa.WriteLine" }
    const exit = { id: "exit-1", type: "Elsa.WriteLine" }
    const node = buildStateNode({
      name: "Approved",
      position: { x: -5, y: 100 },
      isInitial: false,
      layoutDirection: "TB",
      entry,
      exit,
    })

    expect(node.position).toEqual({ x: -5, y: 100 })
    expect(node.targetPosition).toBe(Position.Top)
    expect(node.sourcePosition).toBe(Position.Bottom)
    expect(node.data.activity.entry).toBe(entry)
    expect(node.data.activity.exit).toBe(exit)
    expect(node.data.canStartWorkflow).toBe(false)
  })
})
