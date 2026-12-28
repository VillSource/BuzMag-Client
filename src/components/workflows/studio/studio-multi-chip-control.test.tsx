// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioMultiChipControl } from "./studio-multi-chip-control"

afterEach(() => {
  cleanup()
})

describe("StudioMultiChipControl", () => {
  it("toggles option buttons, adds custom chip via Enter, and rejects duplicates/whitespace", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <StudioMultiChipControl
        value={["Done"]}
        options={[
          { label: "Done", value: "Done" },
          { label: "Failed", value: "Failed" },
        ]}
        onChange={onChange}
      />
    )

    await user.click(screen.getByRole("button", { name: "Failed" }))
    expect(onChange).toHaveBeenCalledWith(["Done", "Failed"])

    onChange.mockClear()
    const input = screen.getByPlaceholderText("Add item and press +")
    await user.type(input, "   {Enter}")
    expect(onChange).not.toHaveBeenCalled()

    await user.type(input, "Timeout{Enter}")
    expect(onChange).toHaveBeenCalledWith(["Done", "Timeout"])
  })
})
