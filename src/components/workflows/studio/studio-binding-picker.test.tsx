// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioInputBindingPicker, StudioOutputBindingPicker } from "./studio-binding-picker"

afterEach(() => {
  cleanup()
})

describe("StudioInputBindingPicker", () => {
  it("disables trigger and shows empty message when no variables are defined", () => {
    render(
      <StudioInputBindingPicker selectedVariableId="" variables={[]} onSelectVariable={vi.fn()} />
    )
    const trigger = screen.getByRole("combobox")
    expect(trigger).toBeDisabled()
    expect(screen.getByText("No variables defined")).toBeInTheDocument()
  })

  it("displays matched variable name and type label", () => {
    render(
      <StudioInputBindingPicker
        selectedVariableId="v1"
        variables={[{ id: "v1", name: "TotalAmount", typeName: "System.Decimal" }]}
        onSelectVariable={vi.fn()}
      />
    )
    expect(screen.getByText("TotalAmount")).toBeInTheDocument()
    expect(screen.getByText("(Decimal)")).toBeInTheDocument()
  })
})

describe("StudioOutputBindingPicker", () => {
  it("shows (Not bound) when unbound and displays matched workflow output", () => {
    const { rerender } = render(
      <StudioOutputBindingPicker
        boundId=""
        variables={[]}
        workflowOutputs={[{ name: "Result", type: "String" }]}
        onSelect={vi.fn()}
      />
    )
    expect(screen.getByText("(Not bound)")).toBeInTheDocument()

    rerender(
      <StudioOutputBindingPicker
        boundId="Result"
        variables={[]}
        workflowOutputs={[{ name: "Result", displayName: "Final Result", type: "String" }]}
        onSelect={vi.fn()}
      />
    )
    expect(screen.getByText("Final Result")).toBeInTheDocument()
  })
})
