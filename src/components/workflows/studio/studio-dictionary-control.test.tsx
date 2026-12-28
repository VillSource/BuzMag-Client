// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DictionaryInputControl } from "./studio-dictionary-control"

afterEach(() => {
  cleanup()
})

describe("DictionaryInputControl", () => {
  it("renders key-value entries, adds entry, and switches to Raw JSON", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DictionaryInputControl value={{ alpha: "1" }} onChange={onChange} />)

    expect(screen.getByDisplayValue("alpha")).toBeInTheDocument()
    expect(screen.getByDisplayValue("1")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Add Entry" }))
    expect(onChange).toHaveBeenCalledWith({ alpha: "1", key2: "" })

    await user.click(screen.getByRole("button", { name: "Raw JSON" }))
    expect(screen.getByRole("button", { name: "Switch to key-value view" })).toBeInTheDocument()
  })

  it("falls back to raw editor when given invalid JSON string", () => {
    render(<DictionaryInputControl value="{not-json" onChange={vi.fn()} />)
    expect(screen.getByDisplayValue("{not-json")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Switch to key-value view" })
    ).not.toBeInTheDocument()
  })
})
