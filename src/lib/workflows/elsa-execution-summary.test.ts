import { describe, expect, it } from "vitest"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { buildWorkflowExecutionSummary } from "@/lib/workflows/elsa-execution-summary"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasNode,
  InspectExecutionStatus,
} from "@/lib/workflows/workflow-types"

function makeNode(
  id: string,
  status: InspectExecutionStatus,
  order: number,
  extra: Partial<NonNullable<ElsaCanvasNode["data"]["inspectMeta"]>> = {}
): ElsaCanvasNode {
  return {
    id,
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.Step" },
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
      outputPorts: [],
      canStartWorkflow: false,
      readOnly: true,
      inspectMeta: {
        status,
        visitOrder: order,
        visitCount: status === "unreached" ? 0 : 1,
        ...extra,
      },
    },
  } as ElsaCanvasNode
}

function makeGraph(
  nodes: ElsaCanvasNode[],
  kind: "flowchart" | "statemachine" = "flowchart"
): DeserializedWorkflowGraph {
  return {
    nodes,
    edges: [],
    isEditableFlowchart: false,
    rootType: kind === "statemachine" ? "Elsa.StateMachine" : "Elsa.Flowchart",
    kind,
    layoutDirection: "LR",
  }
}

describe("buildWorkflowExecutionSummary (black-box)", () => {
  it("reports faulted summary with faultMessage and faultedNodeId", () => {
    const summary = buildWorkflowExecutionSummary(
      makeGraph([
        makeNode("Start", "completed", 1),
        makeNode("Charge", "faulted", 2, { faultMessage: "Card declined" }),
      ]),
      null
    )
    expect(summary).toMatchObject({
      status: "faulted",
      headline: "Failed at Charge",
      subtext: "Card declined",
      faultedNodeId: "Charge",
      unitLabel: "steps",
      visitedCount: 2,
      totalCount: 2,
    })
  })

  it("reports waiting summary for state machine with waiting action labels", () => {
    const summary = buildWorkflowExecutionSummary(
      makeGraph(
        [
          makeNode("Draft", "completed", 1),
          makeNode("Review", "waiting", 2, {
            waitingActions: [
              { id: "a1", label: "Approve", kind: "user" },
              { id: "a2", label: "Reject", kind: "user" },
            ],
          }),
          makeNode("Done", "unreached", 99),
        ],
        "statemachine"
      ),
      null
    )
    expect(summary).toMatchObject({
      status: "waiting",
      headline: "Waiting at Review",
      subtext: "Waiting for: Approve or Reject",
      unitLabel: "states",
      currentNodeId: "Review",
      visitedCount: 2,
      totalCount: 3,
    })
  })

  it("reports running, cancelled, and completed summaries", () => {
    expect(
      buildWorkflowExecutionSummary(makeGraph([makeNode("Run", "running", 1)]), null).headline
    ).toBe("Running Run")

    expect(
      buildWorkflowExecutionSummary(makeGraph([makeNode("Start", "completed", 1)]), {
        subStatus: "Cancelled",
      } as WorkflowInstanceModel)
    ).toMatchObject({ status: "unreached", headline: "Workflow cancelled" })

    expect(
      buildWorkflowExecutionSummary(makeGraph([makeNode("End", "completed", 1)]), null)
    ).toMatchObject({ status: "completed", headline: "Finished at End" })
  })
})
