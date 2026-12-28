// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioAutoSaveBadge } from "./studio-auto-save-badge"

afterEach(() => {
  cleanup()
})

describe("StudioAutoSaveBadge", () => {
  it("renders saving, pending, saved, and idle states", () => {
    const { container, rerender } = render(
      <StudioAutoSaveBadge status="idle" lastSavedAt={null} onRetry={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(<StudioAutoSaveBadge status="saving" lastSavedAt={null} onRetry={vi.fn()} />)
    expect(screen.getByText("Saving...")).toBeInTheDocument()

    rerender(<StudioAutoSaveBadge status="pending" lastSavedAt={null} onRetry={vi.fn()} />)
    expect(screen.getByText("Unsaved")).toBeInTheDocument()

    rerender(
      <StudioAutoSaveBadge
        status="saved"
        lastSavedAt={new Date("2026-01-01T10:30:00Z")}
        onRetry={vi.fn()}
      />
    )
    expect(screen.getByText(/Saved ·/)).toBeInTheDocument()
  })

  it("calls onRetry when Save failed button is clicked", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<StudioAutoSaveBadge status="error" lastSavedAt={null} onRetry={onRetry} />)
    await user.click(screen.getByRole("button", { name: /Save failed/ }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
