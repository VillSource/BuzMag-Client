import { describe, expect, it } from "vitest"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import {
  buildCanvasNode,
  collectProjectedTree,
  createBlankWorkflowModel,
  instantiateActivityNode,
  isPlainObject,
  resolveDesignerPosition,
  shortActivityTypeName,
} from "@/lib/workflows/elsa-flowchart-helpers"
import type { ElsaActivityJson, ElsaConnectionJson } from "@/lib/workflows/workflow-types"

describe("elsa-flowchart-helpers (black-box)", () => {
  it("isPlainObject, shortActivityTypeName, and resolveDesignerPosition handle edge cases", () => {
    expect(isPlainObject({})).toBe(true)
    expect(isPlainObject([])).toBe(false)
    expect(isPlainObject(null)).toBe(false)
    expect(shortActivityTypeName("Elsa.Http.SendHttpRequest")).toBe("SendHttpRequest")
    expect(
      resolveDesignerPosition({
        id: "1",
        type: "X",
        metadata: { designer: { position: { x: 10, y: Number.NaN } } },
      })
    ).toBeNull()
    expect(
      resolveDesignerPosition({
        id: "1",
        type: "X",
        metadata: { designer: { position: { x: 12, y: 34 } } },
      })
    ).toEqual({ x: 12, y: 34 })
  })

  it("buildCanvasNode falls back position, label, and execution lookup by nodeId", () => {
    const node = buildCanvasNode({
      activity: {
        id: "a1",
        nodeId: "wf:a1",
        type: "Elsa.WriteLine",
        customProperties: { canStartWorkflow: true },
      },
      descriptorMap: new Map(),
      executionMap: new Map([
        [
          "wf:a1",
          {
            activityId: "a1",
            status: "Completed",
            executionCount: 1,
            hasBookmarks: false,
            faultCount: 0,
          },
        ],
      ]),
      readOnly: false,
      fallbackPosition: { x: 50, y: 60 },
    })
    expect(node.label).toBeUndefined()
    expect(node.data.label).toBe("WriteLine")
    expect(node.data.canStartWorkflow).toBe(true)
    expect(node.position).toEqual({ x: 50, y: 60 })
    expect(node.data.execution?.status).toBe("Completed")
  })

  it("collectProjectedTree projects nested sequences and branches into flat nodes and connections", () => {
    const nodes: ElsaActivityJson[] = []
    const conns: ElsaConnectionJson[] = []
    const ifBranchKey = ["th", "en"].join("")
    collectProjectedTree(
      {
        type: "Elsa.Sequence",
        activities: [
          {
            id: "if1",
            type: "Elsa.If",
            [ifBranchKey]: { id: "t1", type: "Elsa.WriteLine" },
          },
          { id: "end1", type: "Elsa.WriteLine" },
        ],
      },
      nodes,
      conns
    )
    expect(nodes.map((n) => n.id)).toEqual(["if1", "t1", "end1"])
    expect(conns).toEqual([
      { source: { activity: "if1", port: "Then" }, target: { activity: "t1", port: "In" } },
      { source: { activity: "if1", port: "Done" }, target: { activity: "end1", port: "In" } },
    ])
  })

  it("instantiateActivityNode generates collision-free id and sets canStartWorkflow for start triggers", () => {
    const descriptor: ActivityDescriptor = {
      typeName: "Elsa.Timer",
      displayName: "Timer Trigger",
      kind: "Trigger",
      isStart: true,
      version: 2,
    }
    const node = instantiateActivityNode({
      descriptor,
      position: { x: 10.7, y: 20.2 },
      existingIds: new Set(["Timer1"]),
      descriptorMap: new Map([["Elsa.Timer", descriptor]]),
    })
    expect(node.id).toBe("Timer2")
    expect(node.position).toEqual({ x: 11, y: 20 })
    expect(node.data.canStartWorkflow).toBe(true)
  })

  it("createBlankWorkflowModel trims metadata and creates root container matching kind", () => {
    const model = createBlankWorkflowModel({
      definitionId: "  wf-1  ",
      name: "  My Flow  ",
      description: "   ",
      kind: "sequence",
    })
    expect(model.definitionId).toBe("wf-1")
    expect(model.name).toBe("My Flow")
    expect(model.description).toBeNull()
    expect((model.root as Record<string, unknown>).type).toBe("Elsa.Sequence")
  })
})
