// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

const { applyElkLayoutMock } = vi.hoisted(() => ({
  applyElkLayoutMock: vi.fn(),
}))

vi.mock("@xyflow/react", async (importOriginal) => {
  const actual = await importOriginal<typeof ReactFlowMod>()
  return { ...actual }
})
vi.mock("@/lib/workflows/elsa-elk-layout", async (importOriginal) => {
  const actual = await importOriginal<typeof ElkMod>()
  return { ...actual, applyElkLayout: applyElkLayoutMock }
})

import type * as ReactFlowMod from "@xyflow/react"
import type * as ElkMod from "@/lib/workflows/elsa-elk-layout"
import { useWorkflowStudioGraph } from "@/hooks/use-workflow-studio-graph"

describe("useWorkflowStudioGraph", () => {
  afterEach(() => {
    cleanup()
  })

  it("connects flowchart edges, skips sequence connections, and runs ELK auto-layout", async () => {
    const history = { recordSnapshot: vi.fn(), markDirty: vi.fn() }
    const setInspectorTab = vi.fn()
    const initialNodes = [
      {
        id: "n1",
        type: "elsaActivity",
        position: { x: 0, y: 0 },
        data: { activity: { id: "n1" }, label: "N1" },
      },
      {
        id: "n2",
        type: "elsaActivity",
        position: { x: 200, y: 0 },
        data: { activity: { id: "n2" }, label: "N2" },
      },
    ] as unknown as ElsaCanvasNode[]

    applyElkLayoutMock.mockResolvedValue({
      nodes: initialNodes,
      edges: [{ id: "e1", source: "n1", target: "n2" }] as ElsaCanvasEdge[],
    })

    const { result } = renderHook(() =>
      useWorkflowStudioGraph({
        descriptorMap: new Map(),
        history: history as never,
        setInspectorTab,
      })
    )

    act(() => {
      result.current.setNodes(initialNodes)
      result.current.bumpElkLayoutTick()
    })
    expect(result.current.elkLayoutTick).toBe(1)

    act(() => {
      result.current.onConnect({
        source: "n1",
        target: "n2",
        sourceHandle: "Done",
        targetHandle: null,
      })
    })
    expect(result.current.edges).toHaveLength(1)
    expect(history.recordSnapshot).toHaveBeenCalledTimes(1)

    await act(async () => {
      await result.current.runAutoLayout("TB")
    })
    expect(result.current.layoutDirection).toBe("TB")
    expect(applyElkLayoutMock).toHaveBeenCalledTimes(1)

    act(() => {
      result.current.setActiveKind("sequence")
    })
    const prevEdgesLen = result.current.edges.length
    act(() => {
      result.current.onConnect({
        source: "n1",
        target: "n2",
        sourceHandle: null,
        targetHandle: null,
      })
    })
    expect(result.current.edges).toHaveLength(prevEdgesLen)
  })
})
