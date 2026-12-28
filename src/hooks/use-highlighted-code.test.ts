// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { loadHighlighterMock } = vi.hoisted(() => ({
  loadHighlighterMock: vi.fn(),
}))

vi.mock("@/lib/highlighter", () => ({
  loadHighlighter: loadHighlighterMock,
}))

import { useHighlightedCode } from "@/hooks/use-highlighted-code"

describe("useHighlightedCode", () => {
  beforeEach(() => {
    loadHighlighterMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("returns plain split lines before highlighter resolves and strips a single trailing newline", () => {
    loadHighlighterMock.mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useHighlightedCode("line1\nline2\n", "ts"))
    expect(result.current).toEqual(["line1", "line2"])
    expect(loadHighlighterMock).toHaveBeenCalledWith("ts")
  })

  it("highlights complete lines incrementally and re-tokenizes the tail line", async () => {
    const highlight = vi.fn((text: string) => ({
      lines: text.split("\n").map((line) => `HL:${line}`),
      state: { depth: text.length },
    }))
    loadHighlighterMock.mockResolvedValue({ highlight })

    const { result, rerender } = renderHook(
      ({ code, language }: { code: string; language: string }) =>
        useHighlightedCode(code, language),
      { initialProps: { code: "const a = 1\nconst b", language: "ts" } }
    )

    await waitFor(() => {
      expect(result.current).toEqual(["HL:const a = 1", "HL:const b"])
    })

    highlight.mockClear()
    rerender({ code: "const a = 1\nconst b = 2", language: "ts" })
    expect(result.current).toEqual(["HL:const a = 1", "HL:const b = 2"])
    expect(highlight).toHaveBeenCalledTimes(1)
    expect(highlight).toHaveBeenCalledWith("const b = 2", { depth: 11 })
  })

  it("falls back to plain lines when loadHighlighter rejects", async () => {
    loadHighlighterMock.mockRejectedValue(new Error("grammar missing"))

    const { result } = renderHook(() => useHighlightedCode("a\nb", "unknown"))
    await waitFor(() => {
      expect(loadHighlighterMock).toHaveBeenCalledWith("unknown")
    })
    expect(result.current).toEqual(["a", "b"])
  })

  it("resets incremental state when language changes and ignores stale promise resolution", async () => {
    let resolveFirst: ((value: unknown) => void) | undefined
    const firstPromise = new Promise((resolve) => {
      resolveFirst = resolve
    })
    const secondHighlight = vi.fn((text: string) => ({
      lines: text.split("\n").map((line) => `JS:${line}`),
      state: undefined,
    }))

    loadHighlighterMock
      .mockReturnValueOnce(firstPromise)
      .mockResolvedValueOnce({ highlight: secondHighlight })

    const { result, rerender } = renderHook(
      ({ language }: { language: string }) => useHighlightedCode("x", language),
      { initialProps: { language: "python" } }
    )

    rerender({ language: "js" })
    await waitFor(() => {
      expect(result.current).toEqual(["JS:x"])
    })

    const staleHighlight = vi.fn(() => ({ lines: ["PY:x"], state: undefined }))
    resolveFirst?.({ highlight: staleHighlight })
    await Promise.resolve()

    expect(result.current).toEqual(["JS:x"])
    expect(staleHighlight).not.toHaveBeenCalled()
  })
})
