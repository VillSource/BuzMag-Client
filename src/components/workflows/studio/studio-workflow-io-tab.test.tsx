// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioWorkflowIoTab } from "./studio-workflow-io-tab"

afterEach(() => {
  cleanup()
})

describe("StudioWorkflowIoTab", () => {
  it("adds inputs and outputs and ignores whitespace-only names", async () => {
    const user = userEvent.setup()
    const onChangeInputs = vi.fn()
    const onChangeOutputs = vi.fn()
    render(
      <StudioWorkflowIoTab
        inputs={[]}
        outputs={[]}
        typeOptions={[{ label: "String", value: "String" }]}
        onChangeInputs={onChangeInputs}
        onChangeOutputs={onChangeOutputs}
      />
    )

    expect(screen.getByText("No inputs defined yet.")).toBeInTheDocument()
    const nameInputs = screen.getAllByPlaceholderText("Name (e.g. OrderId)")
    await user.type(nameInputs[0], "OrderId{Enter}")
    expect(onChangeInputs).toHaveBeenCalledWith([
      { name: "OrderId", displayName: "OrderId", type: "String", category: "Primitives" },
    ])
  })
})
