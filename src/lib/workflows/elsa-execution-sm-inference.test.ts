import { describe, expect, it } from "vitest"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { buildStateMachineInspectMaps } from "@/lib/workflows/elsa-execution-sm-inference"
import type {
  ActivityExecutionOverlay,
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

function makeStateNode(id: string, isInitial = false): ElsaCanvasNode {
  return {
    id,
    type: "elsaState",
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.State" },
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
      readOnly: true,
      stateMeta: { isInitial, isFinal: false, outboundCount: 1, isDimmed: false },
    },
  } as ElsaCanvasNode
}

describe("buildStateMachineInspectMaps (black-box)", () => {
  it("tracks taken transitions, waiting states, slotless bridges, and dims unreached states", () => {
    const graph: DeserializedWorkflowGraph = {
      nodes: [
        makeStateNode("Draft", true),
        makeStateNode("Review"),
        makeStateNode("Approved"),
        makeStateNode("Rejected"),
      ],
      edges: [
        {
          id: "e1",
          source: "Draft",
          target: "Review",
          data: {
            transition: {
              name: "Submit",
              from: "Draft",
              to: "Review",
              trigger: { id: "t-submit", type: "App.Event" },
            },
          },
        } as ElsaCanvasEdge,
        {
          id: "e2",
          source: "Review",
          target: "Approved",
          data: {
            transition: {
              name: "Approve",
              from: "Review",
              to: "Approved",
              trigger: { id: "t-approve", type: "App.UserAction" },
            },
          },
        } as ElsaCanvasEdge,
        {
          id: "e3",
          source: "Review",
          target: "Rejected",
          data: { transition: { name: "Reject", from: "Review", to: "Rejected" } },
        } as ElsaCanvasEdge,
      ],
      isEditableFlowchart: false,
      rootType: "Elsa.StateMachine",
      kind: "statemachine",
      layoutDirection: "LR",
    }

    const executionMap = new Map<string, ActivityExecutionOverlay>([
      [
        "t-submit",
        {
          activityId: "t-submit",
          status: "Completed",
          executionCount: 1,
          completedCount: 1,
          hasBookmarks: false,
          faultCount: 0,
        },
      ],
      [
        "t-approve",
        {
          activityId: "t-approve",
          status: "Running",
          executionCount: 1,
          hasBookmarks: true,
          isActivelyBookmarked: true,
          faultCount: 0,
          startedAt: "2026-06-01T10:05:00Z",
        },
      ],
    ])

    buildStateMachineInspectMaps({
      graph,
      instance: { createdAt: "2026-06-01T10:00:00Z", status: "Running" } as WorkflowInstanceModel,
      executionMap,
      summaries: [
        {
          id: "r1",
          activityId: "t-submit",
          status: "Completed",
          startedAt: "2026-06-01T10:01:00Z",
          completedAt: "2026-06-01T10:02:00Z",
        },
      ],
    })

    expect(graph.nodes[0]?.data.inspectMeta).toMatchObject({ status: "completed", visitOrder: 1 })
    expect(graph.nodes[1]?.data.inspectMeta?.status).toBe("waiting")
    expect(graph.nodes[1]?.data.inspectMeta?.waitingActions?.map((a) => a.label)).toEqual([
      "Approve",
    ])
    expect(graph.nodes[2]?.data.inspectMeta?.status).toBe("unreached")
    expect(graph.nodes[2]?.data.stateMeta?.isDimmed).toBe(true)
    expect(graph.edges[0]?.data?.inspectMeta?.status).toBe("taken")
    expect(graph.edges[1]?.data?.inspectMeta?.status).toBe("waiting")
    expect(graph.edges[1]?.animated).toBe(true)
  })
})
