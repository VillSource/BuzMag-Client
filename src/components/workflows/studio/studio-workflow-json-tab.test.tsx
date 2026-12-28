// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioWorkflowJsonTab, StudioWorkflowVersionsTab } from "./studio-workflow-json-tab"

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}))

afterEach(() => {
  cleanup()
})

describe("StudioWorkflowVersionsTab", () => {
  it("shows empty copy when no versions exist and calls onRevert for non-current version", async () => {
    const user = userEvent.setup()
    const onRevert = vi.fn()
    const { rerender } = render(<StudioWorkflowVersionsTab versions={[]} onRevert={onRevert} />)
    expect(
      screen.getByText("Version history will appear once saved versions are available.")
    ).toBeInTheDocument()

    rerender(
      <StudioWorkflowVersionsTab
        versions={[
          { id: "v2", version: 2, isLatest: true },
          { id: "v1", version: 1, isPublished: true },
        ]}
        currentVersion={2}
        onRevert={onRevert}
      />
    )
    await user.click(screen.getByRole("button", { name: "Revert" }))
    expect(onRevert).toHaveBeenCalledWith(1)
  })
})

describe("StudioWorkflowJsonTab", () => {
  it("copies JSON and applies edited JSON to canvas", async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    })
    const onApplyJson = vi.fn().mockReturnValue(true)

    render(
      <StudioWorkflowJsonTab
        buildSerializedModel={() => ({ definitionId: "d1", name: "Demo" })}
        onApplyJson={onApplyJson}
      />
    )

    await user.click(screen.getByRole("button", { name: "Copy" }))
    expect(writeText).toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Apply to Canvas" }))
    expect(onApplyJson).toHaveBeenCalled()
  })
})
