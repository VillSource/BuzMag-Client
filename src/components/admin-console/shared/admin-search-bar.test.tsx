// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AdminSearchBar, AdminSearchInput } from "./admin-search-bar"

afterEach(() => {
  cleanup()
})

describe("AdminSearchInput & AdminSearchBar", () => {
  it("hides clear button when empty and calls onChange while typing", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<AdminSearchInput value="" placeholder="Search users" onChange={onChange} />)

    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()
    await user.type(screen.getByPlaceholderText("Search users"), "a")
    expect(onChange).toHaveBeenCalledWith("a")
  })

  it("shows clear button when value is non-empty and clears on click", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<AdminSearchInput value="alice" placeholder="Search users" onChange={onChange} />)

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onChange).toHaveBeenCalledWith("")
  })

  it("renders AdminSearchBar with optional mobile action slot", () => {
    render(
      <AdminSearchBar
        value=""
        placeholder="Search groups"
        onChange={vi.fn()}
        mobileAction={<button type="button">New</button>}
      />
    )

    expect(screen.getByPlaceholderText("Search groups")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "New" })).toBeInTheDocument()
  })
})
