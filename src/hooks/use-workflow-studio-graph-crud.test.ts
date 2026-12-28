// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { useStudioNodeCrud } from "@/hooks/use-workflow-studio-graph-crud"

const descriptor: ActivityDescriptor = {
  typeName: "Elsa.WriteLine",
  displayName: "Write Line",
  category: "Console",
  inputs: [],
  outputs: [],
  outcomes: ["Done"],
} as ActivityDescriptor

describe("useStudioNodeCrud", () => {
  afterEach(() => {
    cleanup()
  })

  it("adds, updates, clones, and deletes flowchart nodes while keeping connected edges clean", () => {
    let nodes: ElsaCanvasNode[] = []
    let edges: ElsaCanvasEdge[] = [{ id: "e1", source: "n1", target: "n2" }] as ElsaCanvasEdge[]
    const setNodes = vi.fn((u: ElsaCanvasNode[] | ((p: ElsaCanvasNode[]) => ElsaCanvasNode[])) => {
      nodes = typeof u === "function" ? u(nodes) : u
    })
    const setEdges = vi.fn((u: ElsaCanvasEdge[] | ((p: ElsaCanvasEdge[]) => ElsaCanvasEdge[])) => {
      edges = typeof u === "function" ? u(edges) : u
    })
    const setSelectedNodeId = vi.fn()
    const setSelectedEdgeId = vi.fn()
    const setInspectorTab = vi.fn()
    const history = { recordSnapshot: vi.fn(), markDirty: vi.fn() }
    const descriptorMap = new Map([["Elsa.WriteLine", descriptor]])

    const makeHook = () =>
      renderHook(() =>
        useStudioNodeCrud({
          activeKind: "flowchart",
          nodes,
          edges,
          setNodes,
          setEdges,
          setSelectedNodeId,
          setSelectedEdgeId,
          setInspectorTab,
          descriptorMap,
          isEditableFlowchart: true,
          layoutDirection: "LR",
          history: history as never,
          seq: {
            insertAfterNodeId: null,
            setInsertAfterNodeId: vi.fn(),
            commitSequenceNodes: vi.fn(),
          } as never,
          sm: { cloneStateNode: vi.fn() } as never,
        })
      )

    const addHook = makeHook()
    act(() => {
      addHook.result.current.addActivityNode(descriptor, { x: 100, y: 200 })
    })
    expect(nodes).toHaveLength(1)
    const createdId = nodes[0].id
    expect(setSelectedNodeId).toHaveBeenCalledWith(createdId)
    expect(setInspectorTab).toHaveBeenCalledWith("node")

    const updateHook = makeHook()
    act(() => {
      updateHook.result.current.updateNodeActivity(createdId, (prev) => ({
        ...prev,
        name: "Renamed Node",
      }))
    })
    expect(nodes[0].data.activity.name).toBe("Renamed Node")
    expect(history.markDirty).toHaveBeenCalledTimes(1)

    const cloneHook = makeHook()
    act(() => {
      cloneHook.result.current.cloneSelectedNode(createdId)
    })
    expect(nodes).toHaveLength(2)

    edges = [{ id: "e1", source: createdId, target: nodes[1].id }] as ElsaCanvasEdge[]
    const delHook = makeHook()
    act(() => {
      delHook.result.current.deleteSelectedNode(createdId)
    })
    expect(nodes).toHaveLength(1)
    expect(edges).toHaveLength(0)
    expect(setInspectorTab).toHaveBeenLastCalledWith("properties")
  })

  it("delegates cloning to sm.cloneStateNode in statemachine mode", () => {
    const cloneStateNode = vi.fn()
    const { result } = renderHook(() =>
      useStudioNodeCrud({
        activeKind: "statemachine",
        nodes: [],
        edges: [],
        setNodes: vi.fn(),
        setEdges: vi.fn(),
        setSelectedNodeId: vi.fn(),
        setSelectedEdgeId: vi.fn(),
        setInspectorTab: vi.fn(),
        descriptorMap: new Map(),
        isEditableFlowchart: true,
        layoutDirection: "LR",
        history: { recordSnapshot: vi.fn(), markDirty: vi.fn() } as never,
        seq: {
          insertAfterNodeId: null,
          setInsertAfterNodeId: vi.fn(),
          commitSequenceNodes: vi.fn(),
        } as never,
        sm: { cloneStateNode } as never,
      })
    )

    act(() => {
      result.current.cloneSelectedNode("state-1")
    })
    expect(cloneStateNode).toHaveBeenCalledWith("state-1")
  })
})
