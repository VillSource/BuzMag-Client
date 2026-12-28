import { describe, expect, it } from "vitest"
import {
  resolveTransitionExecFlags,
  serializeFlowToStateMachineRoot,
} from "@/lib/workflows/elsa-statemachine-serializer"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function makeStateNode(id: string, x: number, y: number, isInitial = false): ElsaCanvasNode {
  return {
    id,
    type: "elsaState",
    position: { x, y },
    data: {
      activity: { id, name: id, type: "Elsa.State", entry: null, exit: null },
      label: id,
      subtitle: "Elsa.State",
      categoryVisual: {
        categoryLabel: "Flow",
        iconKey: "box",
        headerBgClass: "",
        iconTextClass: "",
        badgeClass: "",
      },
      hasTargetPort: true,
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: isInitial,
      readOnly: false,
      stateMeta: { isInitial, isFinal: false, outboundCount: 1 },
    },
  }
}

describe("elsa-statemachine-serializer (black-box)", () => {
  it("resolveTransitionExecFlags handles slot-based and slotless transitions", () => {
    expect(
      resolveTransitionExecFlags(
        { from: "A", to: "B", trigger: { id: "t1", type: "X" } },
        new Map([
          [
            "t1",
            {
              activityId: "t1",
              status: "Completed",
              completedCount: 1,
              executionCount: 1,
              hasBookmarks: false,
              faultCount: 0,
            },
          ],
        ])
      )
    ).toEqual({ isExecutedPath: true, isActiveRunningPath: false })

    expect(
      resolveTransitionExecFlags(
        { from: "A", to: "B" },
        undefined,
        new Map([
          [
            "A",
            {
              activityId: "A",
              status: "Completed",
              executionCount: 1,
              hasBookmarks: false,
              faultCount: 0,
            },
          ],
          [
            "B",
            {
              activityId: "B",
              status: "Running",
              executionCount: 1,
              hasBookmarks: false,
              faultCount: 0,
            },
          ],
        ])
      )
    ).toEqual({ isExecutedPath: true, isActiveRunningPath: true })
  })

  it("serializeFlowToStateMachineRoot writes initialState, states, transitions, and designer positions", () => {
    const root = serializeFlowToStateMachineRoot({
      baseRoot: { id: "SM1", activities: [], connections: [] },
      nodes: [makeStateNode("Open", 10.4, 20.6, false), makeStateNode("Closed", 300, 20, true)],
      edges: [
        {
          id: "e1",
          source: "Open",
          target: "Closed",
          data: {
            transition: {
              name: "Close",
              from: "Open",
              to: "Closed",
              trigger: { id: "t1", type: "Elsa.Event" },
              action: { id: "t1", type: "Elsa.WriteLine" },
            },
          },
        } as ElsaCanvasEdge,
      ],
    })

    expect(root.type).toBe("Elsa.StateMachine")
    expect(root.initialState).toBe("Closed")
    expect("activities" in root).toBe(false)
    expect("connections" in root).toBe(false)
    expect(
      (root.metadata as { designer: { positions: Record<string, unknown> } }).designer.positions
    ).toEqual({
      Open: { x: 10, y: 21 },
      Closed: { x: 300, y: 20 },
    })
    const tr = (root.transitions as Array<{ trigger: { id: string }; action: { id: string } }>)[0]
    expect(tr?.trigger.id).not.toBe(tr?.action.id)
  })
})
