import { describe, expect, it } from "vitest"
import { Position } from "@xyflow/react"
import { buildWorkflowEdgePath } from "@/lib/workflows/elsa-edge-routing"

describe("buildWorkflowEdgePath (black-box)", () => {
  it("uses ELK route when drift is within 28px and falls back when drift exceeds threshold", () => {
    const elkResult = buildWorkflowEdgePath({
      sourceX: 10,
      sourceY: 50,
      targetX: 210,
      targetY: 150,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      elkRoute: {
        source: { x: 10, y: 50 },
        target: { x: 210, y: 150 },
        bendPoints: [
          { x: 110, y: 50 },
          { x: 110, y: 150 },
        ],
      },
    })
    expect(elkResult.path).toContain("M 10 50")
    expect(elkResult.path).toContain("Q 110 50")
    expect(elkResult.path).toContain("L 210 150")

    const drifted = buildWorkflowEdgePath({
      sourceX: 100,
      sourceY: 50,
      targetX: 210,
      targetY: 150,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      elkRoute: {
        source: { x: 10, y: 50 },
        target: { x: 210, y: 150 },
        bendPoints: [{ x: 110, y: 50 }],
      },
    })
    expect(drifted.path.startsWith("M100")).toBe(true)
  })

  it("builds horizontal and vertical loop-back paths cleanly", () => {
    const hLoop = buildWorkflowEdgePath({
      sourceX: 300,
      sourceY: 100,
      targetX: 100,
      targetY: 100,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      portIndex: 1,
    })
    expect(hLoop.path).toContain("M 300 100")
    expect(hLoop.labelX).toBe(200)

    const vLoop = buildWorkflowEdgePath({
      sourceX: 100,
      sourceY: 300,
      targetX: 100,
      targetY: 100,
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
    })
    expect(vLoop.path).toContain("M 100 300")
    expect(vLoop.labelY).toBe(200)
  })

  it("builds distinct quadratic curves for parallel state transition edges", () => {
    const e0 = buildWorkflowEdgePath({
      sourceX: 0,
      sourceY: 0,
      targetX: 200,
      targetY: 0,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      isStateTransition: true,
      portIndex: 0,
      portCount: 2,
    })
    const e1 = buildWorkflowEdgePath({
      sourceX: 0,
      sourceY: 0,
      targetX: 200,
      targetY: 0,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      isStateTransition: true,
      portIndex: 1,
      portCount: 2,
    })
    expect(e0.path).toContain("Q ")
    expect(e0.path).not.toBe(e1.path)
    expect(e0.labelY).not.toBe(e1.labelY)
  })

  it("handles zero-length parallel edge without NaN", () => {
    const zero = buildWorkflowEdgePath({
      sourceX: 50,
      sourceY: 50,
      targetX: 50,
      targetY: 50,
      sourcePosition: Position.Top,
      targetPosition: Position.Bottom,
      isStateTransition: true,
      portIndex: 0,
      portCount: 2,
    })
    expect(zero).toEqual({ path: "M 50 50 L 50 50", labelX: 50, labelY: 50 })
  })

  describe("defect audit (black-box)", () => {
    it("does not route a zero-length collinear Right->Left edge as a horizontal loop-back curve", () => {
      const zero = buildWorkflowEdgePath({
        sourceX: 100,
        sourceY: 100,
        targetX: 100,
        targetY: 100,
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
      })
      expect(zero.labelY).toBe(100)
    })
  })
})
