// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstancesMainBody } from "./instances-workspace-parts"

afterEach(() => {
  cleanup()
})

describe("InstancesMainBody", () => {
  const baseProps = {
    isMobile: false,
    isLoading: false,
    isError: false,
    items: [],
    definitionNameById: new Map<string, string>(),
    selectedIds: new Set<string>(),
    onRetry: vi.fn(),
    onToggleSelect: vi.fn(),
    onToggleSelectAll: vi.fn(),
    onPreviewRow: vi.fn(),
    onInspectExecution: vi.fn(),
    onCancel: vi.fn(),
    onExport: vi.fn(),
    onDelete: vi.fn(),
  }

  it("renders loading, error with retry, and empty state", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<InstancesMainBody {...baseProps} isLoading />)
    expect(screen.getByRole("status", { name: "Loading workflows" })).toBeInTheDocument()

    rerender(<InstancesMainBody {...baseProps} isError />)
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(baseProps.onRetry).toHaveBeenCalledTimes(1)

    rerender(<InstancesMainBody {...baseProps} />)
    expect(screen.getByText("No workflow instances found")).toBeInTheDocument()
  })
})
