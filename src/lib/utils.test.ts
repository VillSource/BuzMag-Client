import { describe, expect, it } from "vitest"
import { cn } from "@/lib/utils"

describe("utils (black-box)", () => {
  it("re-exports cn and merges class names cleanly", () => {
    expect(cn("px-2", "py-1")).toBe("px-2 py-1")
    expect(cn("px-2", false, null, undefined, "font-bold")).toBe("px-2 font-bold")
  })
})
