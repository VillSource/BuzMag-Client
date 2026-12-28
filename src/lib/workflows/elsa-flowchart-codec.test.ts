import { describe, expect, it } from "vitest"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { deserializeDefinitionToFlow } from "@/lib/workflows/elsa-flowchart-codec"

const descriptorMap = new Map<string, ActivityDescriptor>([
  [
    "Elsa.If",
    {
      typeName: "Elsa.If",
      displayName: "If",
      category: "Branching",
      ports: [
        { name: "True", displayName: "True" },
        { name: "False", displayName: "False" },
      ],
    },
  ],
])

describe("deserializeDefinitionToFlow (black-box)", () => {
  it("returns empty flowchart graph when definition or root is missing", () => {
    expect(deserializeDefinitionToFlow({ definition: null, descriptorMap })).toEqual({
      nodes: [],
      edges: [],
      isEditableFlowchart: true,
      rootType: "Elsa.Flowchart",
      kind: "flowchart",
      layoutDirection: "LR",
    })
  })

  it("deserializes flowchart activities, connections, viewport, and execution flags", () => {
    const definition = {
      id: "def-1",
      isReadonly: false,
      root: {
        id: "Flow1",
        type: "Elsa.Flowchart",
        metadata: { designer: { pan: { x: 10, y: 20 }, zoom: 1.25, layoutDirection: "TB" } },
        activities: [
          { id: "n1", type: "Elsa.If", metadata: { designer: { position: { x: 0, y: 0 } } } },
          {
            id: "n2",
            type: "Elsa.WriteLine",
            metadata: { designer: { position: { x: 200, y: 0 } } },
          },
        ],
        connections: [
          { source: { activity: "n1", port: "True" }, target: { activity: "n2", port: "In" } },
        ],
      },
    } as unknown as LinkedWorkflowDefinitionModel

    const graph = deserializeDefinitionToFlow({
      definition,
      descriptorMap,
      executionMap: new Map([
        [
          "n1",
          {
            activityId: "n1",
            status: "Completed",
            completedCount: 1,
            executionCount: 1,
            hasBookmarks: false,
            faultCount: 0,
          },
        ],
        [
          "n2",
          {
            activityId: "n2",
            status: "Running",
            executionCount: 1,
            hasBookmarks: false,
            faultCount: 0,
          },
        ],
      ]),
    })

    expect(graph.kind).toBe("flowchart")
    expect(graph.layoutDirection).toBe("TB")
    expect(graph.viewport).toEqual({ x: 10, y: 20, zoom: 1.25 })
    expect(graph.needsAutoLayout).toBe(false)
    expect(graph.nodes).toHaveLength(2)
    expect(graph.edges[0]).toMatchObject({
      id: "e:n1:True->n2:In",
      animated: true,
      data: { isExecutedPath: true, isActiveRunningPath: true, portCount: 2, portIndex: 0 },
    })
  })

  it("delegates Sequence and StateMachine roots and respects forceReadOnly", () => {
    const seqDef = {
      id: "seq-1",
      root: {
        type: "Elsa.Sequence",
        activities: [{ id: "a1", type: "Elsa.WriteLine" }],
      },
    } as unknown as LinkedWorkflowDefinitionModel
    const seq = deserializeDefinitionToFlow({
      definition: seqDef,
      descriptorMap,
      forceReadOnly: true,
    })
    expect(seq.kind).toBe("sequence")
    expect(seq.isEditableFlowchart).toBe(false)

    const smDef = {
      id: "sm-1",
      root: {
        type: "Elsa.StateMachine",
        initialState: "Open",
        states: [{ name: "Open" }],
        transitions: [],
      },
    } as unknown as LinkedWorkflowDefinitionModel
    const sm = deserializeDefinitionToFlow({ definition: smDef, descriptorMap })
    expect(sm.kind).toBe("statemachine")
    expect(sm.nodes[0]?.id).toBe("Open")
  })
})
