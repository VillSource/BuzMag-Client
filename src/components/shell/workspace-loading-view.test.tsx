// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"

afterEach(() => {
  cleanup()
})

describe("WorkspaceLoadingView", () => {
  it("renders polite status region with default label", () => {
    render(<WorkspaceLoadingView />)

    const statuses = screen.getAllByRole("status")
    expect(statuses[0]).toHaveAttribute("aria-live", "polite")
    expect(screen.getByText("Loading workspace...")).toBeInTheDocument()
  })

  it("renders custom loading label", () => {
    render(<WorkspaceLoadingView label="Opening chat..." />)

    expect(screen.getByText("Opening chat...")).toBeInTheDocument()
  })
})
