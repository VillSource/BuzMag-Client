// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"

const { scheduleElkHydrationMock } = vi.hoisted(() => ({
  scheduleElkHydrationMock: vi.fn(),
}))

vi.mock("@/hooks/use-workflow-elk-layout", () => ({
  scheduleElkHydration: scheduleElkHydrationMock,
}))

import { useWorkflowSubflowNavigation } from "@/hooks/use-workflow-subflow"

function makeGraphState() {
  return {
    nodes: [],
    edges: [],
    viewport: undefined,
    layoutDirection: "LR",
    setNodes: vi.fn(),
    setEdges: vi.fn(),
    setViewport: vi.fn(),
    setActiveKind: vi.fn(),
    setIsEditableFlowchart: vi.fn(),
    setLayoutDirection: vi.fn(),
    setSelectedNodeId: vi.fn(),
    setSelectedEdgeId: vi.fn(),
    attachEdgeCallbacks: (e: unknown[]) => e,
    bumpElkLayoutTick: vi.fn(),
    seq: { setInsertAfterNodeId: vi.fn() },
  } as never
}

describe("useWorkflowSubflowNavigation", () => {
  beforeEach(() => {
    scheduleElkHydrationMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("ignores openSubflow when draftModel is null and opens/navigates/resets subflow path when loaded", () => {
    const graphState = makeGraphState()
    const history = { clearStacks: vi.fn(), markDirty: vi.fn() }
    const setInspectorTab = vi.fn()
    const setDraftModel = vi.fn()

    const noModel = renderHook(() =>
      useWorkflowSubflowNavigation({
        draftModel: null,
        setDraftModel,
        descriptorMap: new Map(),
        graphState,
        history: history as never,
        setInspectorTab,
      })
    )
    act(() => {
      noModel.result.current.openSubflow({
        nodeId: "n1",
        slotKey: "body",
        label: "Body",
      })
    })
    expect(noModel.result.current.subflowPath).toEqual([])
    expect(setDraftModel).not.toHaveBeenCalled()

    const model: LinkedWorkflowDefinitionModel = {
      definitionId: "def-1",
      root: {
        id: "root",
        type: "Elsa.Flowchart",
        activities: [
          {
            id: "n1",
            type: "Elsa.ForEach",
            body: { id: "b1", type: "Elsa.Sequence", activities: [] },
          },
        ],
        connections: [],
      },
    } as LinkedWorkflowDefinitionModel

    const { result } = renderHook(() =>
      useWorkflowSubflowNavigation({
        draftModel: model,
        setDraftModel,
        descriptorMap: new Map(),
        graphState,
        history: history as never,
        setInspectorTab,
      })
    )

    act(() => {
      result.current.openSubflow({
        nodeId: "n1",
        slotKey: "body",
        label: "Body",
      })
    })
    expect(result.current.subflowPath).toHaveLength(1)
    expect(history.clearStacks).toHaveBeenCalledTimes(1)
    expect(setInspectorTab).toHaveBeenCalledWith("properties")
    expect(scheduleElkHydrationMock).toHaveBeenCalledTimes(1)

    act(() => {
      result.current.navigateToSubflow(-1)
    })
    expect(result.current.subflowPath).toEqual([])

    act(() => {
      result.current.resetSubflowPath()
    })
    expect(result.current.subflowPath).toEqual([])
  })
})
