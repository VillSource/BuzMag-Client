import { describe, expect, it } from "vitest"
import {
  buildStateTransitionEdge,
  deserializeStateMachineToFlow,
} from "@/lib/workflows/elsa-statemachine-codec"

describe("elsa-statemachine-codec (black-box)", () => {
  it("buildStateTransitionEdge annotates trigger/condition/action flags and execution state", () => {
    const edge = buildStateTransitionEdge({
      edgeId: "sm-edge:0:Approve",
      transition: {
        name: "Approve",
        from: "Review",
        to: "Approved",
        trigger: { id: "t1", type: "App.Event" },
        condition: { typeName: "Boolean", expression: { type: "Literal", value: "true" } },
      },
      pairIndex: 0,
      pairCount: 2,
      readOnly: false,
      executionMap: new Map([
        [
          "t1",
          {
            activityId: "t1",
            status: "Running",
            executionCount: 1,
            hasBookmarks: true,
            faultCount: 0,
          },
        ],
      ]),
    })
    expect(edge).toMatchObject({
      id: "sm-edge:0:Approve",
      animated: true,
      data: {
        portLabel: "Approve",
        isStateTransition: true,
        hasTrigger: true,
        hasCondition: true,
        hasAction: false,
        isActiveRunningPath: true,
      },
    })
  })

  it("deserializeStateMachineToFlow parses states, filters invalid transitions, detects currentState, and flags needsAutoLayout", () => {
    const graph = deserializeStateMachineToFlow({
      rawRoot: {
        type: "Elsa.StateMachine",
        initialState: "Draft",
        currentState: "Review",
        states: [{ name: "Draft" }, { name: "Review" }, { name: "Done" }],
        transitions: [
          { name: "Submit", from: "Draft", to: "Review", condition: true },
          { name: "Broken", from: "Draft", to: "Ghost" },
        ],
      },
      descriptorMap: new Map(),
      executionMap: new Map(),
      readOnly: true,
    })

    expect(graph.kind).toBe("statemachine")
    expect(graph.isEditableFlowchart).toBe(false)
    expect(graph.needsAutoLayout).toBe(true)
    expect(graph.edges).toHaveLength(1)
    expect(graph.nodes.find((n) => n.id === "Draft")?.data.stateMeta?.isInitial).toBe(true)
    expect(graph.nodes.find((n) => n.id === "Done")?.data.stateMeta?.isFinal).toBe(true)
    expect(graph.nodes.find((n) => n.id === "Review")?.data.execution?.status).toBe("Running")
    expect(graph.nodes.find((n) => n.id === "Done")?.data.stateMeta?.isDimmed).toBe(true)
  })
})
