import { describe, expect, it } from "vitest"
import {
  coerceUiHintOutputValue,
  normalizeDateInputValue,
  normalizeDropdownValue,
  normalizeStringList,
  normalizeVariableRefId,
  resolveOptionLabel,
} from "@/lib/workflows/elsa-ui-value-codec"

describe("elsa-ui-value-codec (black-box)", () => {
  it("normalizeStringList handles arrays, JSON arrays, comma-separated strings, and blanks", () => {
    expect(normalizeStringList(["a", "", "b"])).toEqual(["a", "b"])
    expect(normalizeStringList('["x","y"]')).toEqual(["x", "y"])
    expect(normalizeStringList("[invalid")).toEqual([])
    expect(normalizeStringList(" one, two , ")).toEqual(["one", "two"])
    expect(normalizeStringList("   ")).toEqual([])
    expect(normalizeStringList(null)).toEqual([])
  })

  it("normalizeDateInputValue slices date and datetime ISO prefixes", () => {
    expect(normalizeDateInputValue("2026-06-15T14:30:45Z", "date-picker")).toBe("2026-06-15")
    expect(normalizeDateInputValue("2026-06-15T14:30:45Z", "datetime-picker")).toBe(
      "2026-06-15T14:30"
    )
    expect(normalizeDateInputValue("   ", "date-picker")).toBe("")
    expect(normalizeDateInputValue(null, "date-picker")).toBe("")
  })

  it("normalizeDropdownValue and resolveOptionLabel match exact then case-insensitively", () => {
    const opts = [
      { value: "Active", label: "Active Status" },
      { value: "Closed", label: "Closed Status" },
    ]
    expect(normalizeDropdownValue("Active", opts)).toBe("Active")
    expect(normalizeDropdownValue("closed", opts)).toBe("Closed")
    expect(normalizeDropdownValue("Custom", opts)).toBe("Custom")
    expect(normalizeDropdownValue("", opts)).toBeNull()
    expect(normalizeDropdownValue(null, opts)).toBeNull()

    expect(resolveOptionLabel("Active", opts)).toBe("Active Status")
    expect(resolveOptionLabel("Other", opts)).toBe("Other")
    expect(resolveOptionLabel(null, opts)).toBeNull()
  })

  it("normalizeVariableRefId prefers memoryReferenceId then string/id/name", () => {
    expect(normalizeVariableRefId("v2", "mem1")).toBe("mem1")
    expect(normalizeVariableRefId(" v2 ", "")).toBe("v2")
    expect(normalizeVariableRefId({ id: "v3", name: "n" }, "")).toBe("v3")
    expect(normalizeVariableRefId({ name: "onlyName" }, "")).toBe("onlyName")
    expect(normalizeVariableRefId(null, "")).toBe("")
  })

  it("coerceUiHintOutputValue parses JSON for object/json syntaxes, nulls empty numbers, and coerces enum numbers", () => {
    expect(
      coerceUiHintOutputValue('{"a":1}', {
        uiHintKind: "json-editor",
        syntax: "Object",
        previousValue: null,
      })
    ).toEqual({ a: 1 })
    expect(
      coerceUiHintOutputValue("{bad", {
        uiHintKind: "json-editor",
        syntax: "Json",
        previousValue: null,
      })
    ).toBe("{bad")
    expect(
      coerceUiHintOutputValue("", {
        uiHintKind: "number",
        syntax: "Literal",
        previousValue: 10,
      })
    ).toBeNull()
    expect(
      coerceUiHintOutputValue("2", {
        uiHintKind: "drop-down",
        syntax: "Literal",
        previousValue: 1,
      })
    ).toBe(2)
  })
})
