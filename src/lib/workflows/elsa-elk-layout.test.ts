import { beforeEach, describe, expect, it, vi } from "vitest"
import { Position } from "@xyflow/react"

const mockLayout = vi.hoisted(() =>
  vi.fn(async () => ({
    children: [
      { id: "a", x: 10, y: 20 },
      { id: "b", x: 260, y: 20 },
    ],
    edges: [
      {
        id: "e1",
        sections: [
          {
            startPoint: { x: 200, y: 60 },
            endPoint: { x: 260, y: 60 },
            bendPoints: [],
          },
        ],
      },
    ],
  }))
)

vi.mock("elkjs/lib/elk.bundled.js", () => ({
  default: class FakeELK {
    layout = mockLayout
  },
}))

import {
  applyElkLayout,
  normalizeLayoutDirection,
  orientNode,
  orientNodes,
} from "@/lib/workflows/elsa-elk-layout"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function makeNode(id: string): ElsaCanvasNode {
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
      hasTargetPort: true,
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: false,
      readOnly: false,
    },
  }
}

describe("elsa-elk-layout (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("normalizeLayoutDirection defaults anything other than TB to LR", () => {
    expect(normalizeLayoutDirection("TB")).toBe("TB")
    expect(normalizeLayoutDirection("LR")).toBe("LR")
    expect(normalizeLayoutDirection("unknown")).toBe("LR")
  })

  it("orientNode and orientNodes set handle positions per direction", () => {
    const lr = orientNode(makeNode("a"), "LR")
    expect(lr.targetPosition).toBe(Position.Left)
    expect(lr.sourcePosition).toBe(Position.Right)

    const tb = orientNodes([makeNode("a")], "TB")
    expect(tb[0]?.targetPosition).toBe(Position.Top)
    expect(tb[0]?.sourcePosition).toBe(Position.Bottom)
  })

  it("applyElkLayout returns empty graph immediately without invoking ELK", async () => {
    const res = await applyElkLayout([], [])
    expect(res).toEqual({ nodes: [], edges: [] })
    expect(mockLayout).not.toHaveBeenCalled()
  })

  it("applyElkLayout positions connected nodes via ELK, places orphans, shifts margin, and attaches routes", async () => {
    const nodes = [makeNode("a"), makeNode("b"), makeNode("orphan")]
    const edges: ElsaCanvasEdge[] = [{ id: "e1", source: "a", target: "b" }]

    const res = await applyElkLayout(nodes, edges, "LR")
    expect(mockLayout).toHaveBeenCalledTimes(1)
    expect(res.nodes).toHaveLength(3)

    // minX was 10 -> shifted +38 to 48; minY was 20 -> shifted +28 to 48
    expect(res.nodes[0]?.position).toEqual({ x: 48, y: 48 })
    expect(res.nodes[1]?.position).toEqual({ x: 298, y: 48 })
    expect(res.nodes[0]?.data.activity.metadata?.designer?.position).toEqual({ x: 48, y: 48 })
    expect(res.edges[0]?.data?.elkRoute).toEqual({
      source: { x: 238, y: 88 },
      target: { x: 298, y: 88 },
      bendPoints: [],
    })
  })
})
