// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioInputValueBody } from "./studio-input-value-body"

vi.mock("@/components/workflows/studio/studio-js-expression-editor", () => ({
  StudioJsExpressionEditor: ({ value }: { value: string }) => (
    <div data-testid="js-editor">{value}</div>
  ),
}))

vi.mock("@/components/workflows/studio/studio-ui-hint-controls", () => ({
  CodeInputControl: ({ language }: { language: string }) => (
    <div data-testid="code-editor">{language}</div>
  ),
}))

afterEach(() => {
  cleanup()
})

describe("StudioInputValueBody", () => {
  const baseProps = {
    activity: { id: "a1", type: "Elsa.WriteLine" },
    descriptor: { name: "text", displayName: "Text" },
    uiHintKind: "single-line" as const,
    uiSpecMeta: {},
    options: [],
    variables: [{ id: "v1", name: "Msg" }],
    workflowInputs: [],
    workflowOutputs: [],
    disabled: false,
    onBindVariable: vi.fn(),
    onChangeActivity: vi.fn(),
  }

  it("renders JS editor for JavaScript syntax and CodeInputControl for json syntax", () => {
    const { rerender } = render(
      <StudioInputValueBody
        {...baseProps}
        decoded={{
          syntax: "JavaScript",
          value: "1 + 2",
          typeName: "String",
          isWrapped: true,
        }}
      />
    )
    expect(screen.getByTestId("js-editor")).toHaveTextContent("1 + 2")

    rerender(
      <StudioInputValueBody
        {...baseProps}
        decoded={{
          syntax: "Json",
          value: "{}",
          typeName: "Object",
          isWrapped: true,
        }}
      />
    )
    expect(screen.getByTestId("code-editor")).toHaveTextContent("json")
  })

  it("renders expression textarea for unknown expression syntax", () => {
    render(
      <StudioInputValueBody
        {...baseProps}
        decoded={{
          syntax: "Liquid",
          value: "{{ name }}",
          typeName: "String",
          isWrapped: true,
        }}
      />
    )
    expect(screen.getByPlaceholderText("Enter Liquid expression...")).toHaveValue("{{ name }}")
  })
})
