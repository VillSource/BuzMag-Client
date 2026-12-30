// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstancesTable } from "./instances-table"

afterEach(() => {
  cleanup()
})

describe("InstancesTable", () => {
  const item = {
    id: "inst-1",
    definitionId: "def-1",
    status: "Running" as const,
    version: 1,
    incidentCount: 0,
    correlationId: "c-42",
  }

  it("handles row preview, steps button, select all, and action menu Cancel Run", async () => {
    const user = userEvent.setup()
    const onPreviewRow = vi.fn()
    const onInspectExecution = vi.fn()
    const onCancel = vi.fn()
    const onToggleSelectAll = vi.fn()

    render(
      <InstancesTable
        items={[item]}
        definitionNameById={new Map([["def-1", "Order Sync"]])}
        selectedIds={new Set()}
        onToggleSelect={vi.fn()}
        onToggleSelectAll={onToggleSelectAll}
        onPreviewRow={onPreviewRow}
        onInspectExecution={onInspectExecution}
        onCancel={onCancel}
        onExport={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Order Sync")).toBeInTheDocument()
    await user.click(screen.getByText("Order Sync"))
    expect(onPreviewRow).toHaveBeenCalledWith(item)

    await user.click(screen.getByRole("button", { name: /steps/i }))
    expect(onInspectExecution).toHaveBeenCalledWith("inst-1")

    await user.click(screen.getByRole("checkbox", { name: "Select all instances" }))
    expect(onToggleSelectAll).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Instance actions" }))
    await user.click(await screen.findByRole("menuitem", { name: "Cancel Run" }))
    expect(onCancel).toHaveBeenCalledWith("inst-1")
  })
})
