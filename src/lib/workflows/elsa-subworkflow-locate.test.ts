import { describe, expect, it } from "vitest"
import {
  applyFaultMarkersToGraph,
  collectFaultedActivityIds,
  collectFaultedParentsAtPath,
  locateActivityInWorkflowTree,
} from "@/lib/workflows/elsa-subworkflow-locate"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

const workflowRoot = {
  type: "Elsa.StateMachine",
  states: [
    {
      name: "Review",
      entry: {
        id: "entrySeq",
        type: "Elsa.Sequence",
        activities: [{ id: "notify1", type: "Elsa.SendEmail" }],
      },
    },
  ],
  transitions: [
    {
      name: "Approve",
      from: "Review",
      to: "Done",
      action: {
        id: "actFlow",
        type: "Elsa.Flowchart",
        activities: [{ id: "boom1", type: "Elsa.Http" }],
      },
    },
  ],
}

describe("elsa-subworkflow-locate (black-box)", () => {
  it("locateActivityInWorkflowTree finds top-level states and nested subflow activities", () => {
    expect(locateActivityInWorkflowTree(null, "boom1")).toBeNull()
    expect(locateActivityInWorkflowTree(workflowRoot, "")).toBeNull()
    expect(locateActivityInWorkflowTree(workflowRoot, "Review")).toEqual({
      path: [],
      nodeId: "Review",
    })
    expect(locateActivityInWorkflowTree(workflowRoot, "notify1")).toEqual({
      path: [{ ownerKind: "state", nodeId: "Review", slotKey: "entry", label: "Entry" }],
      nodeId: "notify1",
    })
    expect(locateActivityInWorkflowTree(workflowRoot, "boom1")).toEqual({
      path: [
        {
          ownerKind: "transition",
          nodeId: "sm-edge:0:Approve",
          slotKey: "action",
          label: "Action",
        },
      ],
      nodeId: "boom1",
    })
  })

  it("collectFaultedActivityIds combines executionMap, incidents, and fault/error journal entries", () => {
    const ids = collectFaultedActivityIds({
      executionMap: new Map([
        ["a1", { status: "Faulted" }],
        ["a2", { status: "Completed" }],
      ]),
      incidents: [{ activityId: "a3" }],
      journal: [
        { activityId: "a4", eventName: "Faulted" },
        { activityId: "a5", eventName: "Completed" },
      ],
    })
    expect([...ids]).toEqual(["a1", "a3", "a4"])
  })

  it("collectFaultedParentsAtPath maps nested faults to parent nodes/edges at current path", () => {
    const atRoot = collectFaultedParentsAtPath({
      root: workflowRoot,
      currentPath: [],
      faultedIds: ["notify1", "boom1"],
    })
    expect([...atRoot.faultedNodeIds]).toEqual(["Review"])
    expect([...atRoot.faultedEdgeIds]).toEqual(["sm-edge:0:Approve"])

    const atNested = collectFaultedParentsAtPath({
      root: workflowRoot,
      currentPath: [{ ownerKind: "state", nodeId: "Review", slotKey: "entry", label: "Entry" }],
      faultedIds: ["notify1", "boom1"],
    })
    expect([...atNested.faultedNodeIds]).toEqual(["notify1"])
    expect(atNested.faultedEdgeIds.size).toBe(0)
  })

  it("applyFaultMarkersToGraph marks faulted nodes and edges on graph", () => {
    const graph: DeserializedWorkflowGraph = {
      nodes: [
        {
          id: "Review",
          data: {
            stateMeta: { isInitial: true, isFinal: false, outboundCount: 1, isDimmed: true },
          },
        } as ElsaCanvasNode,
      ],
      edges: [
        { id: "sm-edge:0:Approve", source: "Review", target: "Done", data: {} } as ElsaCanvasEdge,
      ],
      isEditableFlowchart: false,
      rootType: "Elsa.StateMachine",
      kind: "statemachine",
      layoutDirection: "LR",
    }
    applyFaultMarkersToGraph(graph, {
      faultedNodeIds: new Set(["Review"]),
      faultedEdgeIds: new Set(["sm-edge:0:Approve"]),
    })
    expect(graph.nodes[0]?.data.execution?.status).toBe("Faulted")
    expect(graph.nodes[0]?.data.stateMeta?.isDimmed).toBe(false)
    expect(graph.edges[0]?.data?.hasFaultedSubflow).toBe(true)
  })
})
