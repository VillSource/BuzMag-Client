// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MasterDataDetailActions, MasterDataListViewport } from "./master-data-list-viewport"

afterEach(() => {
  cleanup()
})

describe("MasterDataListViewport", () => {
  const baseProps = {
    isLoading: false,
    isError: false,
    isEmpty: false,
    errorTitle: "Load failed",
    errorDescription: "Retry later.",
    onRetry: vi.fn(),
    emptyIcon: <span>icon</span>,
    emptyTitle: "No items",
    emptyDescription: "Nothing found.",
    mobileContent: <div>Mobile list</div>,
    desktopContent: <div>Desktop table</div>,
  }

  it("shows loading skeleton when isLoading is true", () => {
    render(<MasterDataListViewport {...baseProps} isLoading />)
    expect(screen.getByRole("status", { name: "Loading list" })).toBeInTheDocument()
  })

  it("shows error state and triggers onRetry when isError is true", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<MasterDataListViewport {...baseProps} isError onRetry={onRetry} />)

    expect(screen.getByText("Load failed")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("shows empty state when isEmpty is true", () => {
    render(<MasterDataListViewport {...baseProps} isEmpty />)
    expect(screen.getByText("No items")).toBeInTheDocument()
    expect(screen.getByText("Nothing found.")).toBeInTheDocument()
  })

  it("renders mobile and desktop slots when data is present", () => {
    render(<MasterDataListViewport {...baseProps} />)
    expect(screen.getByText("Mobile list")).toBeInTheDocument()
    expect(screen.getByText("Desktop table")).toBeInTheDocument()
  })
})

describe("MasterDataDetailActions", () => {
  it("renders Set Default only for active non-default items and invokes callbacks", async () => {
    const user = userEvent.setup()
    const onSetDefault = vi.fn()
    const onEdit = vi.fn()
    const onToggleActive = vi.fn()
    const onDelete = vi.fn()

    const { rerender } = render(
      <MasterDataDetailActions
        isActive
        isDefault={false}
        onSetDefault={onSetDefault}
        onEdit={onEdit}
        onToggleActive={onToggleActive}
        onDelete={onDelete}
      />
    )

    await user.click(screen.getByRole("button", { name: "Set Default" }))
    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "Deactivate" }))

    expect(onSetDefault).toHaveBeenCalledTimes(1)
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onToggleActive).toHaveBeenCalledTimes(1)

    rerender(
      <MasterDataDetailActions
        isActive={false}
        isDefault={false}
        onSetDefault={onSetDefault}
        onEdit={onEdit}
        onToggleActive={onToggleActive}
        onDelete={onDelete}
      />
    )

    expect(screen.queryByRole("button", { name: "Set Default" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Activate" })).toBeInTheDocument()
  })

  it("exposes an accessible name on the destructive delete button", () => {
    render(
      <MasterDataDetailActions
        isActive
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: /delete/i })).toBeInTheDocument()
  })

  it("disables Set Default and Toggle buttons while pending", () => {
    render(
      <MasterDataDetailActions
        isActive
        isDefault={false}
        onSetDefault={vi.fn()}
        isSettingDefault
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        isTogglingActive
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Set Default" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Deactivate" })).toBeDisabled()
  })
})
