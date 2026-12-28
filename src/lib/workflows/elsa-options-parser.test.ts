import { describe, expect, it } from "vitest"
import {
  extractStaticUiOptionsFromDescriptor,
  hasRefreshUiSpec,
  parsePropertyOptionsFromResponse,
} from "@/lib/workflows/elsa-options-parser"

describe("elsa-options-parser (black-box)", () => {
  it("hasRefreshUiSpec detects top-level and nested refresh flags", () => {
    expect(hasRefreshUiSpec({ uiSpecifications: { refresh: true } })).toBe(true)
    expect(hasRefreshUiSpec({ uiSpecifications: { dropdown: { refresh: true } } })).toBe(true)
    expect(hasRefreshUiSpec({ uiSpecifications: { refresh: false } })).toBe(false)
    expect(hasRefreshUiSpec({})).toBe(false)
  })

  it("parsePropertyOptionsFromResponse parses strings, records, deeply nested payloads, and handles circular refs", () => {
    expect(
      parsePropertyOptionsFromResponse(
        { selectList: [{ Value: "1", Text: "One" }, { Id: "2" }] },
        []
      )
    ).toEqual([
      { value: "1", label: "One" },
      { value: "2", label: "2" },
    ])

    expect(
      parsePropertyOptionsFromResponse({ data: { nested: { custom: ["a", "b"] } } }, [])
    ).toEqual([
      { value: "a", label: "a" },
      { value: "b", label: "b" },
    ])

    // Circular object should not infinite loop
    const circ: Record<string, unknown> = {}
    circ.self = circ
    expect(parsePropertyOptionsFromResponse(circ, ["fallback"])).toEqual([
      { value: "fallback", label: "fallback" },
    ])
  })

  it("extractStaticUiOptionsFromDescriptor ignores arbitrary non-priority arrays", () => {
    expect(
      extractStaticUiOptionsFromDescriptor({
        uiSpecifications: { someRandomArray: ["nope"] },
      })
    ).toEqual([])
    expect(
      extractStaticUiOptionsFromDescriptor({
        uiSpecifications: { options: [{ key: "k1", title: "Key 1" }] },
      })
    ).toEqual([{ value: "k1", label: "Key 1" }])
  })
})
