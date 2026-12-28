// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioSubflowBreadcrumb } from "./studio-subflow-breadcrumb"

afterEach(() => {
  cleanup()
})

describe("StudioSubflowBreadcrumb", () => {
  it("returns null when path is empty", () => {
    const { container } = render(
      <StudioSubflowBreadcrumb rootLabel="Root" path={[]} onNavigate={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("navigates back, to root, and switches container kind", async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    const onSwitchKind = vi.fn()
    render(
      <StudioSubflowBreadcrumb
        rootLabel="Main Flow"
        activeKind="sequence"
        canSwitchKind
        onSwitchKind={onSwitchKind}
        path={[
          { nodeId: "n1", slotKey: "body", label: "Loop Body" },
          { nodeId: "n2", slotKey: "then", label: "Then Branch" },
        ]}
        onNavigate={onNavigate}
      />
    )

    expect(screen.getByRole("button", { name: "Then Branch" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Back" }))
    await user.click(screen.getByRole("button", { name: "Main Flow" }))
    await user.click(screen.getByRole("button", { name: "Loop Body" }))
    await user.click(screen.getByRole("button", { name: /Switch to/ }))

    expect(onNavigate).toHaveBeenNthCalledWith(1, 0)
    expect(onNavigate).toHaveBeenNthCalledWith(2, -1)
    expect(onNavigate).toHaveBeenNthCalledWith(3, 0)
    expect(onSwitchKind).toHaveBeenCalledWith("flowchart")
  })
})
