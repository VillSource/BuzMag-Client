import { beforeEach, describe, expect, it, vi } from "vitest"
import type * as ElkLayoutModule from "@/lib/workflows/elsa-elk-layout"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

const { applyElkLayoutMock } = vi.hoisted(() => ({
  applyElkLayoutMock: vi.fn(),
}))

vi.mock("@/lib/workflows/elsa-elk-layout", async (importOriginal) => {
  const actual = await importOriginal<typeof ElkLayoutModule>()
  return {
    ...actual,
    applyElkLayout: applyElkLayoutMock,
  }
})

import { scheduleElkHydration } from "@/hooks/use-workflow-elk-layout"

function makeNode(id: string): ElsaCanvasNode {
  return {
    id,
    type: "elsaActivity",
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.WriteLine" },
      label: id,
      subtitle: "Elsa.WriteLine",
      categoryVisual: {
        label: "Console",
        accent: "#000",
        softBg: "#fff",
        border: "#ccc",
        iconKey: "terminal",
      },
      hasTargetPort: true,
      outputPorts: [],
      canStartWorkflow: false,
      readOnly: false,
    },
  } as unknown as ElsaCanvasNode
}

function makeEdge(id: string): ElsaCanvasEdge {
  return { id, source: "a", target: "b" } as ElsaCanvasEdge
}

function makeGraph(overrides: Partial<DeserializedWorkflowGraph> = {}): DeserializedWorkflowGraph {
  return {
    nodes: [makeNode("a")],
    edges: [makeEdge("e1")],
    isEditableFlowchart: true,
    rootType: "Elsa.Flowchart",
    kind: "flowchart",
    layoutDirection: "LR",
    needsAutoLayout: true,
    ...overrides,
  }
}

describe("scheduleElkHydration", () => {
  beforeEach(() => {
    applyElkLayoutMock.mockReset()
  })

  it("returns undefined and skips layout when needsAutoLayout is false or nodes are empty", () => {
    const setNodes = vi.fn()
    const setEdges = vi.fn()
    const attachEdgeCallbacks = vi.fn((e: ElsaCanvasEdge[]) => e)

    expect(
      scheduleElkHydration({
        parsed: makeGraph({ needsAutoLayout: false }),
        setNodes,
        setEdges,
        attachEdgeCallbacks,
      })
    ).toBeUndefined()

    expect(
      scheduleElkHydration({
        parsed: makeGraph({ nodes: [] }),
        setNodes,
        setEdges,
        attachEdgeCallbacks,
      })
    ).toBeUndefined()

    expect(applyElkLayoutMock).not.toHaveBeenCalled()
    expect(setNodes).not.toHaveBeenCalled()
    expect(setEdges).not.toHaveBeenCalled()
  })

  it("runs ELK layout and updates nodes, decorated edges, and calls onLayoutComplete", async () => {
    const laidOutNodes = [makeNode("a-laid")]
    const laidOutEdges = [makeEdge("e1-laid")]
    const decoratedEdges = [makeEdge("e1-decorated")]
    applyElkLayoutMock.mockResolvedValue({ nodes: laidOutNodes, edges: laidOutEdges })

    const setNodes = vi.fn()
    const setEdges = vi.fn()
    const attachEdgeCallbacks = vi.fn(() => decoratedEdges)
    const onLayoutComplete = vi.fn()

    const cleanup = scheduleElkHydration({
      parsed: makeGraph(),
      setNodes,
      setEdges,
      attachEdgeCallbacks,
      onLayoutComplete,
    })

    expect(cleanup).toBeTypeOf("function")
    await Promise.resolve()
    await Promise.resolve()

    expect(setNodes).toHaveBeenCalledWith(laidOutNodes)
    expect(attachEdgeCallbacks).toHaveBeenCalledWith(laidOutEdges)
    expect(setEdges).toHaveBeenCalledWith(decoratedEdges)
    expect(onLayoutComplete).toHaveBeenCalledTimes(1)
  })

  it("cancels state updates when cleanup is invoked before layout resolves", async () => {
    let resolveLayout!: (value: { nodes: ElsaCanvasNode[]; edges: ElsaCanvasEdge[] }) => void
    const deferred = new Promise<{ nodes: ElsaCanvasNode[]; edges: ElsaCanvasEdge[] }>(
      (resolve) => {
        resolveLayout = resolve
      }
    )
    applyElkLayoutMock.mockReturnValue(deferred)

    const setNodes = vi.fn()
    const setEdges = vi.fn()
    const attachEdgeCallbacks = vi.fn((e: ElsaCanvasEdge[]) => e)
    const onLayoutComplete = vi.fn()

    const cleanup = scheduleElkHydration({
      parsed: makeGraph(),
      setNodes,
      setEdges,
      attachEdgeCallbacks,
      onLayoutComplete,
    })

    cleanup?.()
    resolveLayout({ nodes: [makeNode("late")], edges: [] })
    await Promise.resolve()
    await Promise.resolve()

    expect(setNodes).not.toHaveBeenCalled()
    expect(setEdges).not.toHaveBeenCalled()
    expect(onLayoutComplete).not.toHaveBeenCalled()
  })

  it("swallows or handles ELK layout rejections without causing an unhandled promise rejection", async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on("unhandledRejection", onUnhandled)
    try {
      applyElkLayoutMock.mockRejectedValue(new Error("ELK worker crashed"))
      scheduleElkHydration({
        parsed: makeGraph(),
        setNodes: vi.fn(),
        setEdges: vi.fn(),
        attachEdgeCallbacks: (e) => e,
      })
      await new Promise((resolve) => {
        setTimeout(resolve, 20)
      })
      expect(unhandled).toHaveLength(0)
    } finally {
      process.off("unhandledRejection", onUnhandled)
    }
  })
})
