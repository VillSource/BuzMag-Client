import { describe, expect, it, vi } from "vitest"
import { MarkerType } from "@xyflow/react"
import { bindDeleteCallback, createConnectedEdge } from "@/lib/workflows/elsa-canvas-edges"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function makeNode(id: string, portNames: string[]): ElsaCanvasNode {
  return {
    id,
    type: "elsaActivity",
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.If" },
      label: id,
      subtitle: "If",
      categoryVisual: {
        categoryLabel: "Flow",
        iconKey: "git-branch",
        headerBgClass: "",
        iconTextClass: "",
        badgeClass: "",
      },
      hasTargetPort: true,
      outputPorts: portNames.map((name) => ({ name, displayName: name })),
      canStartWorkflow: false,
      readOnly: false,
    },
  }
}

describe("elsa-canvas-edges (black-box)", () => {
  it("bindDeleteCallback attaches onDeleteEdge immutably", () => {
    const fn = vi.fn()
    const edge = { id: "e1", source: "a", target: "b" } as ElsaCanvasEdge
    const bound = bindDeleteCallback(edge, fn)
    expect(bound.data?.onDeleteEdge).toBe(fn)
    expect(edge.data).toBeUndefined()
  })

  it("createConnectedEdge returns null when source or target is missing", () => {
    const onDelete = vi.fn()
    expect(
      createConnectedEdge(
        { source: "", target: "b", sourceHandle: null, targetHandle: null },
        [],
        onDelete
      )
    ).toBeNull()
    expect(
      createConnectedEdge(
        { source: "a", target: "", sourceHandle: null, targetHandle: null },
        [],
        onDelete
      )
    ).toBeNull()
  })

  it("createConnectedEdge builds edge metadata with port index, count, and label visibility", () => {
    const onDelete = vi.fn()
    const nodes = [makeNode("n1", ["True", "False"]), makeNode("n2", ["Done"])]

    const branchEdge = createConnectedEdge(
      { source: "n1", target: "n2", sourceHandle: "False", targetHandle: "In" },
      nodes,
      onDelete
    )
    expect(branchEdge).toMatchObject({
      id: "e:n1:False->n2:In",
      source: "n1",
      target: "n2",
      sourceHandle: "False",
      targetHandle: "In",
      type: "elsaEdge",
      markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      data: {
        portLabel: "False",
        showPortLabel: true,
        portIndex: 1,
        portCount: 2,
        readOnly: false,
        onDeleteEdge: onDelete,
      },
    })

    const singleDoneEdge = createConnectedEdge(
      { source: "n2", target: "n1", sourceHandle: null, targetHandle: null },
      nodes,
      onDelete
    )
    expect(singleDoneEdge?.data).toMatchObject({
      portLabel: "Done",
      showPortLabel: false,
      portIndex: 0,
      portCount: 1,
    })
  })
})
