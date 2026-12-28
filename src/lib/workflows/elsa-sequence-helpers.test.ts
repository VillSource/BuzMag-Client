import { describe, expect, it } from "vitest"
import { Position } from "@xyflow/react"
import {
  buildSequenceChainEdges,
  deserializeSequenceToFlow,
  layoutSequenceNodes,
  mergeSyntheticContainerDescriptors,
  reorderSequenceNodesByPosition,
} from "@/lib/workflows/elsa-sequence-helpers"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function makeNode(id: string, x = 0, y = 0): ElsaCanvasNode {
  return {
    id,
    type: "elsaSequenceStep",
    position: { x, y },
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
      hasTargetPort: true,
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: false,
      readOnly: false,
    },
  }
}

describe("elsa-sequence-helpers (black-box)", () => {
  it("mergeSyntheticContainerDescriptors enables browsing on containers and appends missing synthetics", () => {
    const merged = mergeSyntheticContainerDescriptors([
      { typeName: "Elsa.Flowchart", isBrowsable: false },
      { typeName: "Elsa.WriteLine", isBrowsable: true },
    ])
    expect(merged.find((d) => d.typeName === "Elsa.Flowchart")?.isBrowsable).toBe(true)
    expect(merged.some((d) => d.typeName === "Elsa.Sequence")).toBe(true)
  })

  it("layoutSequenceNodes positions nodes along LR or TB axis and updates handle orientation", () => {
    const lr = layoutSequenceNodes([makeNode("a"), makeNode("b")], "LR")
    expect(lr[0]?.position).toEqual({ x: 64, y: 160 })
    expect(lr[1]?.position).toEqual({ x: 420, y: 160 })
    expect(lr[0]?.sourcePosition).toBe(Position.Right)

    const tb = layoutSequenceNodes([makeNode("a"), makeNode("b")], "TB")
    expect(tb[0]?.position).toEqual({ x: 200, y: 64 })
    expect(tb[1]?.position).toEqual({ x: 200, y: 208 })
    expect(tb[0]?.sourcePosition).toBe(Position.Bottom)
  })

  it("buildSequenceChainEdges chains adjacent steps with execution path flags", () => {
    const edges = buildSequenceChainEdges(
      [makeNode("a"), makeNode("b"), makeNode("c")],
      new Map([
        [
          "a",
          {
            activityId: "a",
            status: "Completed",
            completedCount: 1,
            executionCount: 1,
            hasBookmarks: false,
            faultCount: 0,
          },
        ],
        [
          "b",
          {
            activityId: "b",
            status: "Running",
            executionCount: 1,
            hasBookmarks: false,
            faultCount: 0,
          },
        ],
      ])
    )
    expect(edges).toHaveLength(2)
    expect(edges[0]).toMatchObject({
      id: "e:seq:a->b",
      animated: true,
      data: { isExecutedPath: true, isActiveRunningPath: true, isSequenceLink: true },
    })
    expect(edges[1]?.data?.isExecutedPath).toBe(false)
  })

  it("reorderSequenceNodesByPosition sorts by x (LR) or y (TB) and detects order changes", () => {
    const res1 = reorderSequenceNodesByPosition([makeNode("b", 200, 0), makeNode("a", 50, 0)], "LR")
    expect(res1.changed).toBe(true)
    expect(res1.reordered.map((n) => n.id)).toEqual(["a", "b"])

    const res2 = reorderSequenceNodesByPosition([makeNode("a", 0, 50), makeNode("b", 0, 200)], "TB")
    expect(res2.changed).toBe(false)
  })

  it("deserializeSequenceToFlow assigns sequenceMeta indices and builds chain edges", () => {
    const graph = deserializeSequenceToFlow({
      rawRoot: {
        type: "Elsa.Sequence",
        activities: [
          { id: "s1", type: "Elsa.WriteLine" },
          { id: "s2", type: "Elsa.WriteLine" },
        ],
      },
      descriptorMap: new Map(),
      readOnly: false,
      layoutDirection: "TB",
    })
    expect(graph.kind).toBe("sequence")
    expect(graph.nodes[0]?.data.sequenceMeta).toEqual({ stepIndex: 0, totalSteps: 2 })
    expect(graph.nodes[1]?.data.sequenceMeta).toEqual({ stepIndex: 1, totalSteps: 2 })
    expect(graph.edges).toHaveLength(1)
  })
})
