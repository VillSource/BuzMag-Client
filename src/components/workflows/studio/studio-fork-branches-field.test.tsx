// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioForkBranchesField } from "./studio-fork-branches-field"

afterEach(() => {
  cleanup()
})

describe("StudioForkBranchesField", () => {
  it("shows empty message and adds a new branch", async () => {
    const user = userEvent.setup()
    const onChangeActivity = vi.fn()
    render(
      <StudioForkBranchesField
        activity={{ id: "f1", type: "Elsa.Fork" }}
        onChangeActivity={onChangeActivity}
      />
    )
    expect(screen.getByText(/No parallel branches configured yet/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add Branch" }))
    expect(onChangeActivity).toHaveBeenCalledWith(
      expect.objectContaining({ branches: ["Branch 1"] })
    )
  })

  it("preserves focus on branch input while typing (regression check for key={branch})", async () => {
    const user = userEvent.setup()
    const { useState } = await import("react")
    function Wrapper() {
      const [activity, setActivity] = useState({
        id: "f1",
        type: "Elsa.Fork",
        branches: ["Alpha"],
      })
      return <StudioForkBranchesField activity={activity} onChangeActivity={setActivity} />
    }
    render(<Wrapper />)
    const input = screen.getByDisplayValue("Alpha")
    await user.click(input)
    await user.type(input, " X")
    expect(input).toHaveFocus()
    expect(input).toHaveValue("Alpha X")

    await user.clear(input)
    await user.type(input, "Beta")
    expect(input).toHaveFocus()
    expect(input).toHaveValue("Beta")
  })
})
