import { describe, expect, it } from "vitest"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import {
  extractItemsArray,
  extractStaticUiOptions,
  formatWorkflowError,
  groupDescriptorsByCategory,
  parseActivityDescriptors,
  parseDefinitionLabelIds,
  parseExpressionDescriptors,
  parsePagedDefinitions,
  parsePropertyOptions,
  parseStrategyOptions,
  parseWorkflowDefinitionModel,
  parseWorkflowLabels,
  toSafeNumber,
} from "@/lib/workflows/elsa-api-parsers"

describe("elsa-api-parsers (black-box)", () => {
  it("extractItemsArray supports raw arrays and known wrapper keys", () => {
    expect(extractItemsArray([1, 2])).toEqual([1, 2])
    expect(extractItemsArray({ descriptors: [1] })).toEqual([1])
    expect(extractItemsArray({ definitions: [2] })).toEqual([2])
    expect(extractItemsArray({ versions: [3] })).toEqual([3])
    expect(extractItemsArray({ data: [4] })).toEqual([4])
    expect(extractItemsArray(null)).toEqual([])
    expect(extractItemsArray({})).toEqual([])
  })

  it("toSafeNumber parses finite numbers and numeric strings", () => {
    expect(toSafeNumber(10)).toBe(10)
    expect(toSafeNumber(" 25 ")).toBe(25)
    expect(toSafeNumber("   ", 5)).toBe(5)
    expect(toSafeNumber(Number.NaN, 3)).toBe(3)
    expect(toSafeNumber("abc", 7)).toBe(7)
  })

  it("parseActivityDescriptors filters missing typeName and injects synthetic containers", () => {
    const parsed = parseActivityDescriptors([{ typeName: "Elsa.WriteLine" }, { name: "bad" }])
    expect(parsed.some((d) => d.typeName === "Elsa.WriteLine")).toBe(true)
    expect(parsed.some((d) => d.typeName === "Elsa.Sequence")).toBe(true)
    expect(parsed.some((d) => d.typeName === "Elsa.Flowchart")).toBe(true)
  })

  it("groupDescriptorsByCategory skips non-browsable descriptors and sorts categories and items", () => {
    const list: ActivityDescriptor[] = [
      { typeName: "B", displayName: "Zeta", category: "Http" },
      { typeName: "A", displayName: "Alpha", category: "Http" },
      { typeName: "C", displayName: "Hidden", category: "Http", isBrowsable: false },
      { typeName: "D", displayName: "Misc" },
    ]
    const grouped = groupDescriptorsByCategory(list)
    expect(grouped.map((g) => g.category)).toEqual(["General", "Http"])
    expect(grouped[1]?.items.map((i) => i.displayName)).toEqual(["Alpha", "Zeta"])
  })

  it("parseExpressionDescriptors filters non-browsable and returns fallback expressions when empty", () => {
    expect(parseExpressionDescriptors([])).toHaveLength(4)
    const parsed = parseExpressionDescriptors([
      { type: "Custom", isBrowsable: true },
      { type: "Hidden", isBrowsable: false },
      { type: "" },
    ])
    expect(parsed).toEqual([{ type: "Custom", isBrowsable: true }])
  })

  it("parseStrategyOptions maps aliases and drops empty values", () => {
    expect(
      parseStrategyOptions([
        { typeName: "s1", displayName: "Strategy 1", description: "Desc" },
        { id: "s2" },
        { label: "Missing value" },
      ])
    ).toEqual([
      { value: "s1", label: "Strategy 1", description: "Desc" },
      { value: "s2", label: "s2", description: undefined },
    ])
  })

  it("parsePropertyOptions and extractStaticUiOptions delegate cleanly", () => {
    expect(parsePropertyOptions({ items: [{ value: "a", text: "Alpha" }] })).toEqual([
      { value: "a", label: "Alpha" },
    ])
    expect(extractStaticUiOptions({ uiSpecifications: { staticItems: ["x", "y"] } })).toEqual([
      { value: "x", label: "x" },
      { value: "y", label: "y" },
    ])
  })

  it("parsePagedDefinitions uses totalCount/count or falls back to items.length", () => {
    expect(parsePagedDefinitions({ items: [{ id: "1" }], count: "9" })).toEqual({
      items: [{ id: "1" }],
      totalCount: 9,
    })
    expect(parsePagedDefinitions([{ id: "1" }, { id: "2" }]).totalCount).toBe(2)
  })

  it("parseWorkflowDefinitionModel unwraps model/workflowDefinition or validates root keys", () => {
    expect(parseWorkflowDefinitionModel(null)).toBeNull()
    expect(parseWorkflowDefinitionModel({})).toBeNull()
    expect(parseWorkflowDefinitionModel({ model: { id: "m1" } })).toEqual({ id: "m1" })
    expect(parseWorkflowDefinitionModel({ workflowDefinition: { definitionId: "d1" } })).toEqual({
      definitionId: "d1",
    })
    expect(parseWorkflowDefinitionModel({ root: { type: "Elsa.Flowchart" } })).toEqual({
      root: { type: "Elsa.Flowchart" },
    })
  })

  it("parseWorkflowLabels and parseDefinitionLabelIds normalize records and arrays", () => {
    expect(
      parseWorkflowLabels([
        { id: "l1", name: "Core", description: "Main", color: "#000" },
        { id: "l2" },
        { id: "" },
      ])
    ).toEqual([
      { id: "l1", name: "Core", description: "Main", color: "#000" },
      { id: "l2", name: "Untitled", description: "", color: "#3b82f6" },
    ])
    expect(parseDefinitionLabelIds(["a", { labelId: "b" }, { id: "c" }])).toEqual(["a", "b", "c"])
    expect(parseDefinitionLabelIds({ labelIds: ["x", "y"] })).toEqual(["x", "y"])
    expect(parseDefinitionLabelIds(null)).toEqual([])
  })

  it("formatWorkflowError handles Error, nested data, validation errors, statusText, and fallback", () => {
    expect(formatWorkflowError(new Error("Bad"), "FB")).toBe("Bad")
    expect(formatWorkflowError({ data: { detail: "Not found" } }, "FB")).toBe("Not found")
    expect(formatWorkflowError({ data: { errors: { name: ["Required"] } } }, "FB")).toBe("Required")
    expect(formatWorkflowError({ statusText: "Unauthorized" }, "FB")).toBe("Unauthorized")
    expect(formatWorkflowError(null, "Fallback")).toBe("Fallback")
  })
})
