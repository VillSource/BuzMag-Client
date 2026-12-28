// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { useWorkflowStudioStateActions } from "@/hooks/use-workflow-studio-state-actions"

describe("useWorkflowStudioStateActions", () => {
  afterEach(() => {
    cleanup()
  })

  it("adds, updates, and reorders state machine transitions", () => {
    let edges: ElsaCanvasEdge[] = []
    const setEdges = vi.fn(
      (updater: ElsaCanvasEdge[] | ((prev: ElsaCanvasEdge[]) => ElsaCanvasEdge[])) => {
        edges = typeof updater === "function" ? updater(edges) : updater
      }
    )
    const setSelectedNodeId = vi.fn()
    const setSelectedEdgeId = vi.fn()
    const setInspectorTab = vi.fn()
    const history = { recordSnapshot: vi.fn(), markDirty: vi.fn() }
    const nodes = [
      {
        id: "s1",
        type: "elsaState",
        position: { x: 0, y: 0 },
        data: { activity: { id: "s1" }, label: "Start" },
      },
      {
        id: "s2",
        type: "elsaState",
        position: { x: 200, y: 0 },
        data: { activity: { id: "s2" }, label: "End" },
      },
    ] as unknown as ElsaCanvasNode[]

    const { result } = renderHook(() =>
      useWorkflowStudioStateActions({
        nodes,
        edges,
        layoutDirection: "LR",
        descriptorMap: new Map(),
        history: history as never,
        setNodes: vi.fn(),
        setEdges,
        setSelectedNodeId,
        setSelectedEdgeId,
        setInspectorTab,
        onDeleteEdge: vi.fn(),
      })
    )

    let id1 = ""
    let id2 = ""
    act(() => {
      id1 = result.current.addTransitionBetween("s1", "s2")
      id2 = result.current.addTransitionBetween("s1", "s2")
    })
    expect(edges).toHaveLength(2)
    expect(setSelectedNodeId).toHaveBeenCalledWith(null)
    expect(setSelectedEdgeId).toHaveBeenLastCalledWith(id2)
    expect(setInspectorTab).toHaveBeenCalledWith("node")

    act(() => {
      result.current.updateTransitionEdge(id1, (prev) => ({ ...prev, trigger: "OnApprove" }))
    })
    expect(edges.find((e) => e.id === id1)?.data?.hasTrigger).toBe(true)
    expect(history.markDirty).toHaveBeenCalledTimes(1)

    act(() => {
      result.current.reorderOutboundTransition("s1", id2, "up")
    })
    expect(edges.map((e) => e.id)).toEqual([id2, id1])
  })
})
