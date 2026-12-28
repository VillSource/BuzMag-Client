// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import {
  useDecoratedStudioNodes,
  useWorkflowStudioSequenceActions,
} from "@/hooks/use-workflow-studio-kind-actions"

function makeNode(id: string, x = 0, y = 0): ElsaCanvasNode {
  return {
    id,
    type: "elsaSequenceStep",
    position: { x, y },
    data: { activity: { id, type: "Elsa.WriteLine" }, label: id },
  } as unknown as ElsaCanvasNode
}

function makeHistory() {
  return {
    recordSnapshot: vi.fn(),
    markDirty: vi.fn(),
  } as never
}

describe("use-workflow-studio-kind-actions", () => {
  afterEach(() => {
    cleanup()
  })

  it("moves sequence steps up/down, records history, and ignores out-of-bounds moves", () => {
    const setNodes = vi.fn()
    const setEdges = vi.fn()
    const history = { recordSnapshot: vi.fn(), markDirty: vi.fn() }
    const nodes = [makeNode("s1", 0, 0), makeNode("s2", 200, 0)]

    const { result } = renderHook(() =>
      useWorkflowStudioSequenceActions({
        nodes,
        edges: [],
        layoutDirection: "LR",
        history: history as never,
        setNodes,
        setEdges,
      })
    )

    act(() => {
      result.current.moveSequenceStep("missing", "up")
      result.current.moveSequenceStep("s1", "up")
    })
    expect(history.recordSnapshot).not.toHaveBeenCalled()

    act(() => {
      result.current.moveSequenceStep("s1", "down")
    })
    expect(history.recordSnapshot).toHaveBeenCalledTimes(1)
    expect(setNodes).toHaveBeenCalledTimes(1)
    expect(setEdges).toHaveBeenCalledTimes(1)

    const passedNodes = setNodes.mock.calls[0][0] as ElsaCanvasNode[]
    expect(passedNodes.map((n) => n.id)).toEqual(["s2", "s1"])
  })

  it("decorates sequence nodes with step metadata and state machine nodes with outbound counts and isFinal", () => {
    const nodes = [makeNode("a"), makeNode("b")]
    const edges = [{ id: "e1", source: "a", target: "b" }] as ElsaCanvasEdge[]
    const noop = vi.fn()

    const seq = renderHook(() =>
      useDecoratedStudioNodes({
        nodes,
        edges,
        activeKind: "sequence",
        onMoveStep: noop,
        onInsertAfter: noop,
        onCloneNode: noop,
        onDeleteNode: noop,
        onSetInitial: noop,
        onAddTransitionFrom: noop,
      })
    )
    expect(seq.result.current[0].data.sequenceMeta?.stepIndex).toBe(0)
    expect(seq.result.current[0].data.sequenceMeta?.totalSteps).toBe(2)

    const sm = renderHook(() =>
      useDecoratedStudioNodes({
        nodes,
        edges,
        activeKind: "statemachine",
        onMoveStep: noop,
        onInsertAfter: noop,
        onCloneNode: noop,
        onDeleteNode: noop,
        onSetInitial: noop,
        onAddTransitionFrom: noop,
      })
    )
    expect(sm.result.current[0].data.stateMeta?.outboundCount).toBe(1)
    expect(sm.result.current[0].data.stateMeta?.isFinal).toBe(false)
    expect(sm.result.current[1].data.stateMeta?.outboundCount).toBe(0)
    expect(sm.result.current[1].data.stateMeta?.isFinal).toBe(true)

    const fc = renderHook(() =>
      useDecoratedStudioNodes({
        nodes,
        edges,
        activeKind: "flowchart",
        onMoveStep: noop,
        onInsertAfter: noop,
        onCloneNode: noop,
        onDeleteNode: noop,
        onSetInitial: noop,
        onAddTransitionFrom: noop,
      })
    )
    expect(fc.result.current).toBe(nodes)
    expect(makeHistory()).toBeDefined()
  })
})
