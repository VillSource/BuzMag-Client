import { describe, expect, it } from "vitest"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { serializeFlowToDefinition } from "@/lib/workflows/elsa-flowchart-serializer"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function makeNode(id: string, x: number, y: number): ElsaCanvasNode {
  return {
    id,
    type: "elsaActivity",
    position: { x, y },
    data: {
      activity: { id, type: "Elsa.WriteLine" },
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
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: false,
      readOnly: false,
    },
  }
}

describe("serializeFlowToDefinition (black-box)", () => {
  it("serializes flowchart nodes, rounded positions, connections, viewport, and strips links", () => {
    const definition = {
      id: "def-1",
      name: "Demo",
      links: [{ href: "/x" }],
      root: { id: "Flow1", type: "Elsa.Flowchart" },
    } as unknown as LinkedWorkflowDefinitionModel

    const result = serializeFlowToDefinition({
      definition,
      nodes: [makeNode("a", 10.6, 20.2), makeNode("b", 200, 20)],
      edges: [
        {
          id: "e1",
          source: "a",
          target: "b",
          sourceHandle: "True",
          targetHandle: "In",
        } as ElsaCanvasEdge,
      ],
      viewport: { x: 15.4, y: 25.8, zoom: 1.2345 },
      layoutDirection: "TB",
    })

    expect("links" in result).toBe(false)
    const root = result.root as Record<string, unknown>
    expect(root.type).toBe("Elsa.Flowchart")
    expect(root.metadata).toEqual({
      designer: { pan: { x: 15, y: 26 }, zoom: 1.23, layoutDirection: "TB" },
    })
    expect((root.activities as Array<Record<string, unknown>>)[0]?.nodeId).toBe("def-1:Flow1:a")
    expect(root.connections).toEqual([
      { source: { activity: "a", port: "True" }, target: { activity: "b", port: "In" } },
    ])
  })

  it("omits connections for Sequence roots", () => {
    const definition = {
      id: "seq-1",
      root: { id: "Seq1", type: "Elsa.Sequence", connections: [{ old: true }] },
    } as unknown as LinkedWorkflowDefinitionModel

    const result = serializeFlowToDefinition({
      definition,
      nodes: [makeNode("a", 0, 0)],
      edges: [],
    })
    const root = result.root as Record<string, unknown>
    expect(root.type).toBe("Elsa.Sequence")
    expect("connections" in root).toBe(false)
  })
})
