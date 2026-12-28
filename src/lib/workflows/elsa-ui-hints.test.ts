import { describe, expect, it } from "vitest"
import {
  extractUiSpecMeta,
  getUiHintLabel,
  resolveUiHintKind,
  shouldFetchServerOptions,
  shouldUseUiHintControl,
} from "@/lib/workflows/elsa-ui-hints"

describe("elsa-ui-hints (black-box)", () => {
  it("resolveUiHintKind prioritizes isSensitive, maps aliases, and infers from CLR type", () => {
    expect(resolveUiHintKind({ uiHint: "drop-down", isSensitive: true }, "String")).toBe("password")
    expect(resolveUiHintKind({ uiHint: "Switch" }, "Object")).toBe("checkbox")
    expect(resolveUiHintKind({ uiHint: "select" }, "String")).toBe("drop-down")
    expect(resolveUiHintKind({ uiHint: "single-line" }, "Int32")).toBe("number")
    expect(resolveUiHintKind({}, "Boolean")).toBe("checkbox")
    expect(resolveUiHintKind({}, "DateTimeOffset")).toBe("datetime-picker")
    expect(resolveUiHintKind({}, "DateOnly")).toBe("date-picker")
    expect(resolveUiHintKind({}, "TimeSpan")).toBe("timespan")
    expect(resolveUiHintKind({}, "String")).toBe("single-line")
  })

  it("getUiHintLabel, shouldFetchServerOptions, and shouldUseUiHintControl behave per contract", () => {
    expect(getUiHintLabel("code-editor")).toBe("Code Editor")
    expect(shouldFetchServerOptions("drop-down")).toBe(true)
    expect(shouldFetchServerOptions("single-line")).toBe(false)

    expect(shouldUseUiHintControl("JavaScript", false, "single-line")).toBe(true)
    expect(shouldUseUiHintControl("Literal", true, "single-line")).toBe(true)
    expect(shouldUseUiHintControl("Object", true, "json-editor")).toBe(true)
    expect(shouldUseUiHintControl("Object", true, "single-line")).toBe(false)
    expect(shouldUseUiHintControl("JavaScript", true, "json-editor")).toBe(false)
  })

  it("extractUiSpecMeta parses placeholder, language, min/max/step/rows from props and code-editor specs", () => {
    expect(extractUiSpecMeta({})).toEqual({})
    expect(
      extractUiSpecMeta({
        uiSpecifications: {
          props: { placeholder: " Enter text ", min: "1", max: 100, step: "0.5", rows: "4" },
          "code-editor": { language: "javascript" },
        },
      })
    ).toEqual({
      placeholder: "Enter text",
      codeLanguage: "javascript",
      min: 1,
      max: 100,
      step: 0.5,
      rows: 4,
    })
  })
})
