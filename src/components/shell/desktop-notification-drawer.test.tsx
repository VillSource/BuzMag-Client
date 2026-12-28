// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NotificationItem } from "@/adapters/types"
import { DesktopNotificationDrawer } from "@/components/shell/desktop-notification-drawer"

const markNavigatingAwayMock = vi.fn()

vi.mock("@/hooks/use-mobile-back-gesture", () => ({
  useMobileBackGesture: () => ({
    markNavigatingAway: markNavigatingAwayMock,
  }),
}))

const notifications: NotificationItem[] = [
  {
    id: "n1",
    title: "Linked notification",
    description: "Has a module link",
    timestamp: "1m ago",
    read: false,
    moduleId: "crm",
  },
  {
    id: "n2",
    title: "Plain notification",
    description: "No navigation link",
    timestamp: "5m ago",
    read: true,
  },
]

beforeEach(() => {
  markNavigatingAwayMock.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("DesktopNotificationDrawer", () => {
  it("renders Close button on desktop and calls onOpenChange(false)", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <DesktopNotificationDrawer
        open={true}
        onOpenChange={onOpenChange}
        isMobile={false}
        notifications={notifications}
        onSelectNotification={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Close notifications" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Back to workspace" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Close notifications" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("renders Back button on mobile and marks navigating away only for linked notifications", async () => {
    const user = userEvent.setup()
    const onSelectNotification = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <DesktopNotificationDrawer
        open={true}
        onOpenChange={onOpenChange}
        isMobile={true}
        notifications={notifications}
        onSelectNotification={onSelectNotification}
        onMarkAllRead={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Back to workspace" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Plain notification/i }))
    expect(markNavigatingAwayMock).not.toHaveBeenCalled()
    expect(onSelectNotification).toHaveBeenCalledWith(notifications[1])

    await user.click(screen.getByRole("button", { name: /Linked notification/i }))
    expect(markNavigatingAwayMock).toHaveBeenCalledTimes(1)
    expect(onSelectNotification).toHaveBeenCalledWith(notifications[0])

    await user.click(screen.getByRole("button", { name: "Back to workspace" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
