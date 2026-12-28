import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import {
  buildOptionLabelLookup,
  getOptionLabel,
  toLabeledOptions,
} from "@/hooks/use-time-attendance-options"

function makeOption(
  overrides: Partial<UnifiedOptionItemDto> & Pick<UnifiedOptionItemDto, "value" | "label">
): UnifiedOptionItemDto {
  return {
    description: null,
    disable: false,
    metadata: {},
    ...overrides,
  }
}

describe("toLabeledOptions", () => {
  it("returns an empty array for empty input", () => {
    expect(toLabeledOptions([])).toEqual([])
  })

  it("maps value, label, disabled, and string colorHex without mutating input", () => {
    const input = [
      makeOption({
        value: "DAY",
        label: "Day Shift",
        disable: true,
        metadata: { colorHex: "#2563eb" },
      }),
      makeOption({
        value: "NIGHT",
        label: "Night Shift",
        metadata: { colorHex: 123 },
      }),
    ]
    const snapshot = structuredClone(input)
    const result = toLabeledOptions(input)

    expect(result).toEqual([
      { value: "DAY", label: "Day Shift", disabled: true, colorHex: "#2563eb" },
      { value: "NIGHT", label: "Night Shift", disabled: false, colorHex: undefined },
    ])
    expect(input).toEqual(snapshot)
  })

  it("handles null metadata safely", () => {
    const bad = [
      makeOption({
        value: "X",
        label: "X",
        metadata: null as unknown as object,
      }),
    ]
    expect(toLabeledOptions(bad)).toEqual([
      { value: "X", label: "X", disabled: false, colorHex: undefined },
    ])
  })
})

describe("buildOptionLabelLookup", () => {
  it("returns an empty lookup for empty options", () => {
    expect(buildOptionLabelLookup([])).toEqual({})
  })

  it("indexes labels by option value and lets the last duplicate win", () => {
    const map = buildOptionLabelLookup([
      makeOption({ value: "A", label: "First" }),
      makeOption({ value: "B", label: "Second" }),
      makeOption({ value: "A", label: "Override" }),
    ])
    expect(map).toEqual({ A: "Override", B: "Second" })
  })
})

describe("getOptionLabel", () => {
  const labelMap = {
    FIXED_WEEKLY: "Fixed Weekly Schedule",
    EMPTY: "",
  }

  it("returns em dash for null, undefined, or empty string", () => {
    expect(getOptionLabel(labelMap, null)).toBe("—")
    expect(getOptionLabel(labelMap, undefined)).toBe("—")
    expect(getOptionLabel(labelMap, "")).toBe("—")
  })

  it("returns the mapped label when found and formats enum value when absent", () => {
    expect(getOptionLabel(labelMap, "FIXED_WEEKLY")).toBe("Fixed Weekly Schedule")
    expect(getOptionLabel(labelMap, "ROTATING_CYCLE")).toBe("Rotating Cycle")
  })

  it("preserves explicit empty-string label mapping via nullish coalescing", () => {
    expect(getOptionLabel(labelMap, "EMPTY")).toBe("")
  })

  it("does not return Object.prototype properties for unmapped keys like toString or constructor", () => {
    const emptyMap = buildOptionLabelLookup([])
    expect(getOptionLabel(emptyMap, "toString")).toBe("Tostring")
    expect(getOptionLabel(emptyMap, "constructor")).toBe("Constructor")
  })
})
