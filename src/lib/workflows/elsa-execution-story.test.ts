import { describe, expect, it } from "vitest"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { buildExecutionStory } from "@/lib/workflows/elsa-execution-story"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

function makeNode(
  id: string,
  status: "completed" | "waiting" | "running" | "faulted" | "unreached",
  isInitial = false
): ElsaCanvasNode {
  return {
    id,
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.Step" },
      label: id,
      subtitle: "Step",
      categoryVisual: {
        categoryLabel: "Flow",
        iconKey: "box",
        headerBgClass: "",
        iconTextClass: "",
        badgeClass: "",
      },
      hasTargetPort: !isInitial,
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: isInitial,
      readOnly: true,
      stateMeta: { isInitial, isFinal: false, outboundCount: 1 },
      inspectMeta: { status, visitOrder: 1, visitCount: status === "unreached" ? 0 : 1 },
    },
  } as ElsaCanvasNode
}

describe("buildExecutionStory (black-box)", () => {
  it("groups repeated state machine transitions into loop milestones and appends active waiting milestone", () => {
    const graph: DeserializedWorkflowGraph = {
      nodes: [makeNode("Draft", "completed", true), makeNode("Review", "waiting")],
      edges: [
        {
          id: "e1",
          source: "Draft",
          target: "Review",
          data: {
            inspectMeta: { status: "taken", displayLabel: "Submit" },
            transition: {
              name: "Submit",
              from: "Draft",
              to: "Review",
              trigger: { id: "t1", type: "App.Event" },
            },
          },
        } as ElsaCanvasEdge,
      ],
      isEditableFlowchart: false,
      rootType: "Elsa.StateMachine",
      kind: "statemachine",
      layoutDirection: "LR",
    }

    const milestones = buildExecutionStory({
      graph,
      instance: { createdAt: "2026-06-01T10:00:00Z" } as WorkflowInstanceModel,
      summaries: [
        {
          id: "r1",
          activityId: "t1",
          status: "Completed",
          startedAt: "2026-06-01T10:01:00Z",
          completedAt: "2026-06-01T10:01:05Z",
        },
        {
          id: "r2",
          activityId: "t1",
          status: "Completed",
          startedAt: "2026-06-01T10:02:00Z",
          completedAt: "2026-06-01T10:02:05Z",
        },
      ],
    })

    expect(milestones).toHaveLength(3)
    expect(milestones[0]?.title).toBe("Started in Draft")
    expect(milestones[1]).toMatchObject({ title: "Submit ×2", isLoopGroup: true, count: 2 })
    expect(milestones[1]?.runs).toHaveLength(2)
    expect(milestones[2]?.title).toBe("Waiting in Review")
  })

  it("builds generic flowchart story skipping canceled records and grouping consecutive runs", () => {
    const graph: DeserializedWorkflowGraph = {
      nodes: [makeNode("s1", "completed", true), makeNode("s2", "completed")],
      edges: [],
      isEditableFlowchart: false,
      rootType: "Elsa.Flowchart",
      kind: "flowchart",
      layoutDirection: "LR",
    }
    const milestones = buildExecutionStory({
      graph,
      instance: null,
      summaries: [
        { id: "1", activityId: "s1", status: "Canceled", startedAt: "2026-06-01T09:00:00Z" },
        {
          id: "2",
          activityId: "s1",
          status: "Completed",
          startedAt: "2026-06-01T10:00:00Z",
          completedAt: "2026-06-01T10:00:01Z",
        },
        {
          id: "3",
          activityId: "s2",
          status: "Completed",
          startedAt: "2026-06-01T10:01:00Z",
          completedAt: "2026-06-01T10:01:02Z",
        },
        {
          id: "4",
          activityId: "s2",
          status: "Completed",
          startedAt: "2026-06-01T10:02:00Z",
          completedAt: "2026-06-01T10:02:02Z",
        },
      ],
    })

    expect(milestones.map((m) => [m.nodeId, m.count])).toEqual([
      ["s1", 1],
      ["s2", 2],
    ])
  })
})
