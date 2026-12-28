// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioJsExpressionEditor } from "./studio-js-expression-editor"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-workflow-js-intellisense", () => ({
  useWorkflowJsIntellisense: () => ({
    serverDts: "",
    localDts: "",
    isFetching: false,
  }),
}))

vi.mock("@/components/shared/monaco-editor", () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea
      data-testid="mock-js-monaco"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}))

afterEach(() => {
  cleanup()
})

describe("StudioJsExpressionEditor", () => {
  it("opens expanded modal and inserts variable and input tokens", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <StudioJsExpressionEditor
        value=""
        label="Condition"
        variables={[{ id: "v1", name: "OrderTotal" }]}
        workflowInputs={[{ name: "CustomerId" }]}
        workflowOutputs={[]}
        onChange={onChange}
      />
    )

    await user.click(screen.getByTitle("Expand JavaScript editor"))
    expect(await screen.findByText("Condition — JavaScript")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "var.OrderTotal" }))
    expect(onChange).toHaveBeenCalledWith("getVariable('OrderTotal')")

    await user.click(screen.getByRole("button", { name: "in.CustomerId" }))
    expect(onChange).toHaveBeenCalledWith(expect.stringContaining("CustomerId"))
  })
})
