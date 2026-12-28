// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstancePreviewPanel } from "./instance-preview-panel"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

afterEach(() => {
  cleanup()
})

describe("InstancePreviewPanel", () => {
  it("returns null when summary has no id", () => {
    const { container } = render(
      <InstancePreviewPanel
        summary={null}
        open
        onOpenChange={vi.fn()}
        onInspectExecution={vi.fn()}
        onOpenDefinition={vi.fn()}
        onCancel={vi.fn()}
        onExport={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders actions for a running instance and fires callbacks", async () => {
    const user = userEvent.setup()
    const onInspectExecution = vi.fn()
    const onOpenDefinition = vi.fn()
    const onCancel = vi.fn()
    const onExport = vi.fn()
    const onDelete = vi.fn()
    const summary = {
      id: "inst-1",
      definitionId: "def-1",
      name: "Live Run",
      status: "Running" as const,
      version: 2,
      incidentCount: 1,
      correlationId: "corr-99",
    }

    render(
      <InstancePreviewPanel
        summary={summary}
        open
        onOpenChange={vi.fn()}
        onInspectExecution={onInspectExecution}
        onOpenDefinition={onOpenDefinition}
        onCancel={onCancel}
        onExport={onExport}
        onDelete={onDelete}
      />
    )

    expect(screen.getByText("1 incident(s)")).toBeInTheDocument()
    expect(screen.getByText("corr-99")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Inspect Execution Graph & Steps" }))
    await user.click(screen.getByRole("button", { name: "Open Definition" }))
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await user.click(screen.getByRole("button", { name: "Export" }))
    await user.click(screen.getByRole("button", { name: "Delete Execution Record" }))

    expect(onInspectExecution).toHaveBeenCalledWith("inst-1")
    expect(onOpenDefinition).toHaveBeenCalledWith("def-1")
    expect(onCancel).toHaveBeenCalledWith("inst-1")
    expect(onExport).toHaveBeenCalledWith("inst-1")
    expect(onDelete).toHaveBeenCalledWith(summary)
  })
})
