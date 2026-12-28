// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"

function makeNode(id: string): ElsaCanvasNode {
  return {
    id,
    type: "elsaActivity",
    position: { x: 0, y: 0 },
    data: {
      activity: { id, type: "Elsa.WriteLine" },
      label: id,
      sequenceMeta: { stepIndex: 0, totalSteps: 1, onDeleteNode: () => {} },
    },
  } as unknown as ElsaCanvasNode
}

describe("useWorkflowStudioHistory", () => {
  afterEach(() => {
    cleanup()
  })

  it("records cloned snapshots without callbacks, supports undo/redo, and tracks dirty/saved ticks", () => {
    const { result } = renderHook(() => useWorkflowStudioHistory())
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)
    expect(result.current.isDirty).toBe(false)

    act(() => {
      result.current.recordSnapshot({ nodes: [makeNode("n1")], edges: [] })
    })
    expect(result.current.canUndo).toBe(true)
    expect(result.current.isDirty).toBe(true)
    const tick1 = result.current.changeTick

    act(() => {
      result.current.markSaved(tick1 + 99)
    })
    expect(result.current.isDirty).toBe(true)

    act(() => {
      result.current.markSaved(tick1)
    })
    expect(result.current.isDirty).toBe(false)

    let applied: { nodes: ElsaCanvasNode[]; edges: unknown[] } | null = null
    act(() => {
      result.current.undo({ nodes: [makeNode("n2")], edges: [] }, (next) => {
        applied = next
      })
    })
    expect(applied?.nodes.map((n) => n.id)).toEqual(["n1"])
    expect(applied?.nodes[0].data.sequenceMeta?.onDeleteNode).toBeUndefined()
    expect(result.current.canRedo).toBe(true)
    expect(result.current.isDirty).toBe(true)

    act(() => {
      result.current.redo({ nodes: [makeNode("n1")], edges: [] }, (next) => {
        applied = next
      })
    })
    expect(applied?.nodes.map((n) => n.id)).toEqual(["n2"])

    act(() => {
      result.current.resetClean()
    })
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)
    expect(result.current.isDirty).toBe(false)
  })

  it("caps undo stack at 35 entries and clears stacks without flipping dirty flag", () => {
    const { result } = renderHook(() => useWorkflowStudioHistory())
    act(() => {
      for (let i = 0; i < 40; i += 1) {
        result.current.recordSnapshot({ nodes: [makeNode(`n-${i}`)], edges: [] })
      }
    })

    let count = 0
    for (let i = 0; i < 40; i += 1) {
      let didUndo = false
      act(() => {
        result.current.undo({ nodes: [], edges: [] }, () => {
          didUndo = true
        })
      })
      if (didUndo) {
        count += 1
      }
    }
    expect(count).toBe(35)

    act(() => {
      result.current.clearStacks()
    })
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)
    expect(result.current.isDirty).toBe(true)
  })
})
