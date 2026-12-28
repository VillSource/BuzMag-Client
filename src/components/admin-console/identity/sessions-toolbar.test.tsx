// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SessionsToolbar } from "./sessions-toolbar"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

afterEach(() => {
  cleanup()
})

describe("SessionsToolbar", () => {
  it("shows Clear button when filters are active on desktop and invokes onReset", async () => {
    const user = userEvent.setup()
    const onReset = vi.fn()

    render(
      <SessionsToolbar
        search=""
        includeInactive
        isFetching={false}
        onSearchChange={vi.fn()}
        onIncludeInactiveChange={vi.fn()}
        onRefresh={vi.fn()}
        onReset={onReset}
      />
    )

    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it("renders mobile icon actions for inactive toggle and refresh", async () => {
    const user = userEvent.setup()
    const onIncludeInactiveChange = vi.fn()
    const onRefresh = vi.fn()
    mockUseIsMobile.mockReturnValue(true)

    render(
      <SessionsToolbar
        search=""
        includeInactive={false}
        isFetching={false}
        onSearchChange={vi.fn()}
        onIncludeInactiveChange={onIncludeInactiveChange}
        onRefresh={onRefresh}
        onReset={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Toggle inactive sessions" }))
    expect(onIncludeInactiveChange).toHaveBeenCalledWith(true)
    await user.click(screen.getByRole("button", { name: "Refresh sessions" }))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })
})
