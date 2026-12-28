import { describe, expect, it, vi } from "vitest"
import { isShellOverlayHistoryEntry } from "@/hooks/use-mobile-back-gesture"

describe("isShellOverlayHistoryEntry", () => {
  it("returns false when window is undefined (SSR/Node)", () => {
    expect(typeof window).toBe("undefined")
    expect(isShellOverlayHistoryEntry()).toBe(false)
  })

  it("returns true for a valid non-empty shellOverlayId string in history.state", () => {
    vi.stubGlobal("window", {
      history: { state: { shellOverlayId: "shell-overlay-123-abc" } },
    })
    expect(isShellOverlayHistoryEntry()).toBe(true)
  })

  it("returns false for null, undefined, primitive, missing, or non-string shellOverlayId states", () => {
    const invalidStates: unknown[] = [
      null,
      undefined,
      {},
      "string-state",
      42,
      { shellOverlayId: null },
      { shellOverlayId: 123 },
      { shellOverlayId: true },
      { shellOverlayId: {} },
    ]
    for (const state of invalidStates) {
      vi.stubGlobal("window", { history: { state } })
      expect(isShellOverlayHistoryEntry()).toBe(false)
    }
  })

  it("returns false for empty or whitespace-only shellOverlayId strings", () => {
    vi.stubGlobal("window", { history: { state: { shellOverlayId: "" } } })
    expect(isShellOverlayHistoryEntry()).toBe(false)

    vi.stubGlobal("window", { history: { state: { shellOverlayId: "   " } } })
    expect(isShellOverlayHistoryEntry()).toBe(false)
  })
})
