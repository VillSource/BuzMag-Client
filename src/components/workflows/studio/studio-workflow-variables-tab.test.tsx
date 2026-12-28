// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioWorkflowVariablesTab } from "./studio-workflow-variables-tab"

afterEach(() => {
  cleanup()
})

describe("StudioWorkflowVariablesTab", () => {
  it("disables Add Variable when empty/whitespace and adds a new variable", async () => {
    const user = userEvent.setup()
    const onChangeVariables = vi.fn()
    render(
      <StudioWorkflowVariablesTab
        variables={[]}
        typeOptions={[{ label: "String", value: "String" }]}
        storageDriverOptions={[{ label: "Memory", value: "Elsa.Memory" }]}
        onChangeVariables={onChangeVariables}
      />
    )

    const addBtn = screen.getByRole("button", { name: "Add Variable" })
    expect(addBtn).toBeDisabled()

    await user.type(screen.getByPlaceholderText("Variable name (e.g. ApprovalStatus)"), "Status")
    expect(addBtn).toBeEnabled()
    await user.click(addBtn)

    expect(onChangeVariables).toHaveBeenCalledWith([
      {
        id: "Var_Status_1",
        name: "Status",
        typeName: "String",
        isArray: false,
        value: null,
        storageDriverTypeName: "Elsa.Memory",
      },
    ])
  })
})
