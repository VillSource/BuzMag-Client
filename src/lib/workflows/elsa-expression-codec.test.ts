import { describe, expect, it } from "vitest"
import {
  findActivityPropertyKey,
  formatClrTypeShortName,
  readActivityInputValue,
  readActivityOutputBinding,
  serializeElsaVariableRef,
  toActivityPropertyKey,
  writeActivityInputValue,
  writeActivityOutputBinding,
  writeSwitchCases,
} from "@/lib/workflows/elsa-expression-codec"
import type { ElsaActivityJson } from "@/lib/workflows/workflow-types"

describe("elsa-expression-codec (black-box)", () => {
  it("toActivityPropertyKey and findActivityPropertyKey match camel, exact, and case-insensitive keys", () => {
    expect(toActivityPropertyKey("Text")).toBe("text")
    expect(toActivityPropertyKey("")).toBe("")
    expect(findActivityPropertyKey({ id: "1", type: "X", text: "a" }, "Text")).toBe("text")
    expect(findActivityPropertyKey({ id: "1", type: "X", TEXT: "a" }, "Text")).toBe("TEXT")
    expect(findActivityPropertyKey({ id: "1", type: "X" }, "Url")).toBe("url")
  })

  it("formatClrTypeShortName handles assembly-qualified CLR names and descriptor records", () => {
    expect(formatClrTypeShortName("System.String, System.Private.CoreLib")).toBe("String")
    expect(formatClrTypeShortName({ name: "CustomDto" })).toBe("CustomDto")
    expect(formatClrTypeShortName(null)).toBe("Object")
  })

  it("serializeElsaVariableRef includes typeName only when present", () => {
    expect(serializeElsaVariableRef({ id: "v1", name: "Count", typeName: "Int32" })).toEqual({
      id: "v1",
      name: "Count",
      typeName: "Int32",
    })
    expect(serializeElsaVariableRef({ name: "Flag" })).toEqual({ id: "Flag", name: "Flag" })
  })

  it("readActivityInputValue decodes wrapped envelopes, variable refs, and unwrapped values", () => {
    const act: ElsaActivityJson = {
      id: "a1",
      type: "Elsa.WriteLine",
      text: {
        typeName: "String",
        expression: { type: "Variable", value: '{"id":"var-1","name":"Msg"}' },
      },
      rawCount: 5,
    }
    expect(readActivityInputValue(act, { name: "Text", typeName: "System.String" })).toEqual({
      syntax: "Variable",
      value: '{"id":"var-1","name":"Msg"}',
      memoryReferenceId: "var-1",
      isWrapped: true,
      typeName: "String",
    })
    expect(
      readActivityInputValue(act, { name: "RawCount", isWrapped: false, typeName: "Int32" })
    ).toEqual({
      syntax: "Literal",
      value: 5,
      memoryReferenceId: "",
      isWrapped: false,
      typeName: "Int32",
    })
  })

  it("writeActivityInputValue updates wrapped/unwrapped values and clears value on Variable syntax transitions", () => {
    const desc = { name: "Text", typeName: "System.String", isWrapped: true }
    const step1 = writeActivityInputValue({ id: "a1", type: "X" }, desc, {
      syntax: "Literal",
      value: "hi",
    })
    expect(step1.text).toEqual({
      typeName: "String",
      expression: { type: "Literal", value: "hi" },
    })
    const step2 = writeActivityInputValue(step1, desc, { syntax: "Variable" })
    expect(step2.text).toEqual({
      typeName: "String",
      expression: { type: "Variable", value: null },
    })
    const step3 = writeActivityInputValue(step2, desc, { syntax: "Literal" })
    expect(step3.text).toEqual({
      typeName: "String",
      expression: { type: "Literal", value: "" },
    })
    // Empty name -> returns same reference
    const same = { id: "a1", type: "X" }
    expect(writeActivityInputValue(same, { name: "" }, { value: "x" })).toBe(same)
  })

  it("reads/writes output bindings and switch cases immutably", () => {
    const withBinding = writeActivityOutputBinding(
      { id: "a1", type: "X" },
      "Result",
      "v-1",
      "String"
    )
    expect(readActivityOutputBinding(withBinding, "Result")).toBe("v-1")
    const cleared = writeActivityOutputBinding(withBinding, "Result", null)
    expect("result" in cleared).toBe(false)
    expect(readActivityOutputBinding(cleared, "Result")).toBe("")

    const withCases = writeSwitchCases({ id: "s1", type: "Elsa.Switch" }, [
      { label: "VIP", condition: { type: "JavaScript", value: "amount > 100" } },
    ])
    expect(withCases.cases).toEqual([
      { label: "VIP", condition: { type: "JavaScript", value: "amount > 100" } },
    ])
  })
})
