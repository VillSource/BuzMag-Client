// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MasterDataStatusFilter } from "./master-data-status-filter"

afterEach(() => {
  cleanup()
})

describe("MasterDataStatusFilter", () => {
  it("renders accessible status filter trigger and displays human-readable label", () => {
    render(<MasterDataStatusFilter value="all" onChange={vi.fn()} />)

    const trigger = screen.getByRole("combobox", { name: "Filter by status" })
    expect(trigger).toBeInTheDocument()
    expect(trigger).toHaveTextContent("All statuses")
  })

  it("displays Active label when value is active and calls onChange on selection", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<MasterDataStatusFilter value="active" onChange={onChange} />)

    const trigger = screen.getByRole("combobox", { name: "Filter by status" })
    expect(trigger).toHaveTextContent("Active")

    await user.click(trigger)
    await user.click(screen.getByRole("option", { name: "Inactive" }))

    expect(onChange).toHaveBeenCalledWith("inactive")
  })
})
