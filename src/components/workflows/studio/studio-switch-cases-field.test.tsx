// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioSwitchCasesField } from "./studio-switch-cases-field"

vi.mock("@/components/workflows/studio/studio-js-expression-editor", () => ({
  StudioJsExpressionEditor: ({
    value,
    onChange,
  }: {
    value: string
    onChange: (v: string) => void
  }) => <input data-testid="case-expr" value={value} onChange={(e) => onChange(e.target.value)} />,
}))

afterEach(() => {
  cleanup()
})

describe("StudioSwitchCasesField", () => {
  it("shows empty copy and adds a new switch case", async () => {
    const user = userEvent.setup()
    const onChangeActivity = vi.fn()
    render(
      <StudioSwitchCasesField
        activity={{ id: "sw1", type: "Elsa.Switch" }}
        variables={[]}
        workflowInputs={[]}
        workflowOutputs={[]}
        onChangeActivity={onChangeActivity}
      />
    )
    expect(screen.getByText(/No branch cases configured yet/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add Case" }))
    expect(onChangeActivity).toHaveBeenCalled()
  })
})
