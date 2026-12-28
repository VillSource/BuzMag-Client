// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioSlotOutputsSection } from "./studio-slot-outputs-section"

afterEach(() => {
  cleanup()
})

describe("StudioSlotOutputsSection", () => {
  it("returns null when descriptor has no outputs", () => {
    const { container } = render(
      <StudioSlotOutputsSection
        activity={{ id: "a1", type: "Elsa.WriteLine" }}
        descriptor={{ typeName: "Elsa.WriteLine", outputs: [] }}
        variables={[]}
        workflowOutputs={[]}
        onChangeActivity={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("shows event hint and supports QuickVariableCreator", async () => {
    const user = userEvent.setup()
    const onCreateVariable = vi.fn().mockReturnValue("var-new")
    const onChangeActivity = vi.fn()

    render(
      <StudioSlotOutputsSection
        activity={{ id: "e1", type: "Elsa.Event", eventName: "OrderCreated" }}
        descriptor={{
          typeName: "Elsa.Event",
          outputs: [{ name: "Result", displayName: "Payload", typeName: "Object" }],
        }}
        variables={[]}
        workflowOutputs={[]}
        onCreateVariable={onCreateVariable}
        onChangeActivity={onChangeActivity}
      />
    )

    expect(screen.getByText("Event Input / Outputs")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "New Variable & Bind" }))
    const input = screen.getByPlaceholderText("Variable name...")
    expect(input).toHaveValue("OrderCreatedInput")

    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(onCreateVariable).toHaveBeenCalledWith("OrderCreatedInput", "Object", null)
    expect(onChangeActivity).toHaveBeenCalled()
  })
})
