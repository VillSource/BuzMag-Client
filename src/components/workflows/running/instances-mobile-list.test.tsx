// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstancesMobileList } from "./instances-mobile-list"

afterEach(() => {
  cleanup()
})

describe("InstancesMobileList", () => {
  it("renders instance cards using definitionNameById fallback and handles clicks", async () => {
    const user = userEvent.setup()
    const onPreviewRow = vi.fn()
    const onInspectExecution = vi.fn()
    const item = {
      id: "inst-1234567890",
      definitionId: "def-1",
      status: "Running" as const,
      version: 2,
      incidentCount: 3,
    }

    render(
      <InstancesMobileList
        items={[item]}
        definitionNameById={new Map([["def-1", "Payroll Run"]])}
        onPreviewRow={onPreviewRow}
        onInspectExecution={onInspectExecution}
      />
    )

    expect(screen.getByText("Payroll Run")).toBeInTheDocument()
    expect(screen.getByText("3")).toBeInTheDocument()
    await user.click(screen.getByText("Payroll Run"))
    await user.click(screen.getByRole("button", { name: /steps/i }))

    expect(onPreviewRow).toHaveBeenCalledWith(item)
    expect(onInspectExecution).toHaveBeenCalledWith("inst-1234567890")
  })
})
