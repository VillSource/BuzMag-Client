// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstancesToolbar } from "./instances-toolbar"

afterEach(() => {
  cleanup()
})

describe("InstancesToolbar", () => {
  it("handles search reset, bulk cancel, and refresh", async () => {
    const user = userEvent.setup()
    const onChangeFilters = vi.fn()
    const onBulkCancel = vi.fn()
    const onRefresh = vi.fn()

    render(
      <InstancesToolbar
        filters={{
          page: 3,
          pageSize: 20,
          searchTerm: "",
          status: "all",
          subStatus: "all",
          definitionId: "all",
        }}
        definitions={[{ definitionId: "def-1", name: "Billing" }]}
        selectedCount={2}
        onChangeFilters={onChangeFilters}
        onRefresh={onRefresh}
        onBulkCancel={onBulkCancel}
        onBulkDelete={vi.fn()}
      />
    )

    expect(screen.getByText("2 selected")).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText("Search instance or correlation ID..."), "x")
    expect(onChangeFilters).toHaveBeenCalledWith({ searchTerm: "x", page: 1 })

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onBulkCancel).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Refresh" }))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })
})
