// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import {
  ELSA_ACTIVITY_DRAG_MIME,
  ELSA_STATE_DRAG_MIME,
  useCanvasInteractions,
  wrapLayoutTrigger,
} from "./workflow-flow-canvas-helpers"

const mockScreenToFlowPosition = vi.fn(({ x, y }: { x: number; y: number }) => ({ x, y }))
const mockFitView = vi.fn().mockResolvedValue(true)

vi.mock("@xyflow/react", () => ({
  useReactFlow: () => ({
    screenToFlowPosition: mockScreenToFlowPosition,
    fitView: mockFitView,
    getNode: vi.fn(),
    setCenter: vi.fn(),
    getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
    setViewport: vi.fn(),
  }),
  useNodesInitialized: () => true,
  useUpdateNodeInternals: () => vi.fn(),
}))

describe("wrapLayoutTrigger", () => {
  it("returns undefined when handler is undefined", () => {
    expect(wrapLayoutTrigger(undefined, vi.fn())).toBeUndefined()
  })

  it("invokes handler then calls onTrigger", async () => {
    const handler = vi.fn().mockResolvedValue(undefined)
    const onTrigger = vi.fn()
    const wrapped = wrapLayoutTrigger(handler, onTrigger)
    wrapped?.("LR")
    await Promise.resolve()
    await Promise.resolve()
    expect(handler).toHaveBeenCalledWith("LR")
    expect(onTrigger).toHaveBeenCalledTimes(1)
  })
})

describe("useCanvasInteractions", () => {
  it("handles state and activity drops when editable and ignores drops when readOnly", () => {
    const onDropState = vi.fn()
    const onDropActivity = vi.fn()
    const descriptor = { typeName: "Elsa.WriteLine", displayName: "WriteLine" }
    const descriptorMap = new Map([["Elsa.WriteLine", descriptor]])

    const { result, rerender } = renderHook(
      ({ readOnly }: { readOnly: boolean }) =>
        useCanvasInteractions({
          nodes: [],
          readOnly,
          descriptorMap,
          onDropActivity,
          onDropState,
        }),
      { initialProps: { readOnly: false } }
    )

    act(() => {
      result.current.handleDrop({
        preventDefault: vi.fn(),
        clientX: 10,
        clientY: 20,
        dataTransfer: {
          getData: (mime: string) => (mime === ELSA_STATE_DRAG_MIME ? "1" : ""),
        },
      } as unknown as React.DragEvent)
    })
    expect(onDropState).toHaveBeenCalledWith({ x: 10, y: 20 })

    act(() => {
      result.current.handleDrop({
        preventDefault: vi.fn(),
        clientX: 30,
        clientY: 40,
        dataTransfer: {
          getData: (mime: string) => (mime === ELSA_ACTIVITY_DRAG_MIME ? "Elsa.WriteLine" : ""),
        },
      } as unknown as React.DragEvent)
    })
    expect(onDropActivity).toHaveBeenCalledWith(descriptor, { x: 30, y: 40 })

    onDropActivity.mockClear()
    rerender({ readOnly: true })
    act(() => {
      result.current.handleDrop({
        preventDefault: vi.fn(),
        clientX: 30,
        clientY: 40,
        dataTransfer: { getData: () => "Elsa.WriteLine" },
      } as unknown as React.DragEvent)
    })
    expect(onDropActivity).not.toHaveBeenCalled()
  })
})
