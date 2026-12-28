// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioLiteralInputControl } from "./studio-input-controls"

afterEach(() => {
  cleanup()
})

describe("StudioLiteralInputControl", () => {
  it("renders boolean switch and toggles value", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <StudioLiteralInputControl
        uiHintKind="checkbox"
        value={false}
        options={[]}
        onChange={onChange}
      />
    )
    expect(screen.getByText("Disabled (false)")).toBeInTheDocument()
    await user.click(screen.getByRole("switch"))
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it("renders loading options state when fetching with no options yet", () => {
    render(
      <StudioLiteralInputControl
        uiHintKind="drop-down"
        value=""
        options={[]}
        isLoadingOptions
        onChange={vi.fn()}
      />
    )
    expect(screen.getByText("Loading options...")).toBeInTheDocument()
  })

  it("renders number, multiline, and color-picker controls", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <StudioLiteralInputControl uiHintKind="number" value={5} options={[]} onChange={onChange} />
    )
    expect(screen.getByRole("spinbutton")).toHaveValue(5)

    rerender(
      <StudioLiteralInputControl
        uiHintKind="multi-line"
        value="Line 1"
        options={[]}
        onChange={onChange}
      />
    )
    await user.type(screen.getByDisplayValue("Line 1"), "!")
    expect(onChange).toHaveBeenCalledWith("Line 1!")

    rerender(
      <StudioLiteralInputControl
        uiHintKind="color-picker"
        value="#ef4444"
        options={[]}
        onChange={onChange}
      />
    )
    expect(screen.getByPlaceholderText("#3b82f6")).toHaveValue("#ef4444")
  })
})
