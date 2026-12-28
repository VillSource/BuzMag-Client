import { describe, expect, it } from "vitest"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import {
  applyInspectViewAndHover,
  enrichGraphWithInspectMeta,
} from "@/lib/workflows/elsa-execution-inference"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

function makeGraph(): DeserializedWorkflowGraph {
  const n1 = {
    id: "n1",
    position: { x: 0, y: 0 },
    data: {
      activity: { id: "n1", type: "Elsa.Start" },
      label: "Start",
      subtitle: "Start",
      categoryVisual: {
        categoryLabel: "Flow",
        iconKey: "box",
        headerBgClass: "",
        iconTextClass: "",
        badgeClass: "",
      },
      hasTargetPort: false,
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: true,
      readOnly: true,
      execution: {
        activityId: "n1",
        status: "Completed",
        executionCount: 1,
        completedCount: 1,
        hasBookmarks: false,
        faultCount: 0,
        startedAt: "2026-06-01T10:00:00Z",
        durationMs: 50,
      },
    },
  } as ElsaCanvasNode
  const n2 = {
    ...n1,
    id: "n2",
    data: {
      ...n1.data,
      activity: { id: "n2", type: "Elsa.Fail" },
      label: "Fail",
      execution: {
        activityId: "n2",
        status: "Faulted",
        executionCount: 1,
        hasBookmarks: false,
        faultCount: 1,
        startedAt: "2026-06-01T10:01:00Z",
      },
    },
  } as ElsaCanvasNode
  const n3 = {
    ...n1,
    id: "n3",
    data: {
      ...n1.data,
      activity: { id: "n3", type: "Elsa.End" },
      label: "End",
      execution: undefined,
    },
  } as ElsaCanvasNode

  const edges: ElsaCanvasEdge[] = [
    { id: "e1", source: "n1", target: "n2", data: { portLabel: "Done" } },
    { id: "e2", source: "n2", target: "n3", data: { portLabel: "Done" } },
  ]
  return {
    nodes: [n1, n2, n3],
    edges,
    isEditableFlowchart: false,
    rootType: "Elsa.Flowchart",
    kind: "flowchart",
    layoutDirection: "LR",
  }
}

describe("elsa-execution-inference (black-box)", () => {
  it("enrichGraphWithInspectMeta annotates visit order, fault message, and edge statuses without mutating input", () => {
    const graph = makeGraph()
    const instance = {
      workflowState: { incidents: [{ activityId: "n2", message: "Boom!" }] },
    } as WorkflowInstanceModel

    const enriched = enrichGraphWithInspectMeta({
      graph,
      instance,
      executionMap: new Map(),
      summaries: [],
    })

    expect(graph.nodes[0]?.data.inspectMeta).toBeUndefined()
    expect(enriched.nodes[0]?.data.inspectMeta).toMatchObject({
      status: "completed",
      visitOrder: 1,
      visitCount: 1,
    })
    expect(enriched.nodes[1]?.data.inspectMeta).toMatchObject({
      status: "faulted",
      visitOrder: 2,
      faultMessage: "Boom!",
    })
    expect(enriched.nodes[2]?.data.inspectMeta).toMatchObject({
      status: "unreached",
      visitCount: 0,
    })
    expect(enriched.edges[0]?.data?.inspectMeta?.status).toBe("faulted")
    expect(enriched.edges[1]?.data?.inspectMeta?.status).toBe("unreached")
  })

  it("applyInspectViewAndHover filters to executed path in path mode and marks hovered node/edge", () => {
    const enriched = enrichGraphWithInspectMeta({
      graph: makeGraph(),
      instance: null,
      executionMap: new Map(),
      summaries: [],
    })

    const filtered = applyInspectViewAndHover({
      graph: enriched,
      viewMode: "path",
      hoverTarget: { nodeId: "n1", edgeId: "e1" },
    })

    expect(filtered.nodes.map((n) => n.id)).toEqual(["n1", "n2"])
    expect(filtered.edges.map((e) => e.id)).toEqual(["e1"])
    expect(filtered.nodes[0]?.data.inspectMeta?.isHovered).toBe(true)
    expect(filtered.nodes[1]?.data.inspectMeta?.isHovered).toBeUndefined()
    expect(filtered.edges[0]?.data?.inspectMeta?.isHovered).toBe(true)
  })
})
