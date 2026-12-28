// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"

describe("OrgLookupSelect", () => {
  afterEach(cleanup)

  it("renders placeholder, opens options, and calls onValueChange", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()

    render(
      <OrgLookupSelect
        value=""
        onValueChange={onValueChange}
        options={[
          { value: "eng", label: "Engineering" },
          { value: "hr", label: "Human Resources", disable: true },
        ]}
        placeholder="Select department"
        ariaLabel="Department"
      />
    )

    const trigger = screen.getByRole("combobox", { name: "Department" })
    expect(trigger).toHaveTextContent("Select department")

    await user.click(trigger)
    await user.click(await screen.findByRole("option", { name: "Engineering" }))
    expect(onValueChange).toHaveBeenCalledWith("eng")
  })

  it("shows empty fallback message when options list is empty without emptyOption", async () => {
    const user = userEvent.setup()
    render(
      <OrgLookupSelect
        value=""
        onValueChange={vi.fn()}
        options={[]}
        placeholder="Select item"
        ariaLabel="Item"
      />
    )

    await user.click(screen.getByRole("combobox", { name: "Item" }))
    expect(await screen.findByText("No options available")).toBeInTheDocument()
  })

  it("supports emptyOptionValue and emptyOptionLabel", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <OrgLookupSelect
        value="all"
        onValueChange={onValueChange}
        options={[{ value: "a", label: "Alpha" }]}
        placeholder="Filter"
        emptyOptionValue="all"
        emptyOptionLabel="All entities"
        ariaLabel="Filter entity"
      />
    )

    const trigger = screen.getByRole("combobox", { name: "Filter entity" })
    expect(trigger).toHaveTextContent("All entities")

    await user.click(trigger)
    await user.click(await screen.findByRole("option", { name: "Alpha" }))
    expect(onValueChange).toHaveBeenCalledWith("a")
  })

  it("respects disabled state", () => {
    render(
      <OrgLookupSelect
        value=""
        onValueChange={vi.fn()}
        options={[{ value: "a", label: "Alpha" }]}
        placeholder="Select"
        disabled
        ariaLabel="Disabled select"
      />
    )

    expect(screen.getByRole("combobox", { name: "Disabled select" })).toBeDisabled()
  })
})
