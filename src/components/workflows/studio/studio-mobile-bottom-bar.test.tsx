// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioMobileBottomBar } from "./studio-mobile-bottom-bar"

afterEach(() => {
  cleanup()
})

describe("StudioMobileBottomBar", () => {
  it("uses onAddState for statemachine and triggers all dock actions", async () => {
    const user = userEvent.setup()
    const onAddState = vi.fn()
    const onOpenInspector = vi.fn()
    const onAutoLayout = vi.fn()
    const onOpenTestRun = vi.fn()
    const onPublish = vi.fn()

    render(
      <StudioMobileBottomBar
        activeKind="statemachine"
        canEdit
        selectedNodeLabel="Review"
        onOpenToolbox={vi.fn()}
        onAddState={onAddState}
        onOpenInspector={onOpenInspector}
        onAutoLayout={onAutoLayout}
        onOpenTestRun={onOpenTestRun}
        onPublish={onPublish}
      />
    )

    await user.click(screen.getByRole("button", { name: "State" }))
    await user.click(screen.getByRole("button", { name: "Review" }))
    await user.click(screen.getByTitle("Auto-Layout"))
    await user.click(screen.getByTitle("Run"))
    await user.click(screen.getByTitle("Publish"))

    expect(onAddState).toHaveBeenCalledTimes(1)
    expect(onOpenInspector).toHaveBeenCalledTimes(1)
    expect(onAutoLayout).toHaveBeenCalledTimes(1)
    expect(onOpenTestRun).toHaveBeenCalledTimes(1)
    expect(onPublish).toHaveBeenCalledTimes(1)
  })

  it("hides add and publish controls in readonly mode", () => {
    render(
      <StudioMobileBottomBar
        canEdit={false}
        onOpenToolbox={vi.fn()}
        onOpenInspector={vi.fn()}
        onAutoLayout={vi.fn()}
        onOpenTestRun={vi.fn()}
        onPublish={vi.fn()}
      />
    )
    expect(screen.queryByRole("button", { name: "Activity" })).not.toBeInTheDocument()
    expect(screen.queryByTitle("Publish")).not.toBeInTheDocument()
  })
})
