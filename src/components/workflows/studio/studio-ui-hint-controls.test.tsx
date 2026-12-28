// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  CheckListInputControl,
  PasswordInputControl,
  RadioListInputControl,
} from "./studio-ui-hint-controls"

afterEach(() => {
  cleanup()
})

describe("PasswordInputControl", () => {
  it("toggles visibility between password and text", async () => {
    const user = userEvent.setup()
    render(<PasswordInputControl value="secret" onChange={vi.fn()} />)
    const input = screen.getByDisplayValue("secret")
    expect(input).toHaveAttribute("type", "password")
    await user.click(screen.getByTitle("Show value"))
    expect(input).toHaveAttribute("type", "text")
  })
})

describe("RadioListInputControl", () => {
  it("renders radio options and calls onChange", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <RadioListInputControl
        value="a"
        options={[
          { label: "Alpha", value: "a" },
          { label: "Beta", value: "b" },
        ]}
        onChange={onChange}
      />
    )
    await user.click(screen.getByRole("radio", { name: "Beta" }))
    expect(onChange).toHaveBeenCalledWith("b")
  })
})

describe("CheckListInputControl", () => {
  it("toggles checkbox options", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <CheckListInputControl
        value={["a"]}
        options={[
          { label: "Alpha", value: "a" },
          { label: "Beta", value: "b" },
        ]}
        onChange={onChange}
      />
    )
    await user.click(screen.getByRole("checkbox", { name: "Beta" }))
    expect(onChange).toHaveBeenCalledWith(["a", "b"])
  })
})
