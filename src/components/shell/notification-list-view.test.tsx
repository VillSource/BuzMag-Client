// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NotificationItem } from "@/adapters/types"
import { NotificationListView } from "@/components/shell/notification-list-view"

afterEach(() => {
  cleanup()
})

const notifications: NotificationItem[] = [
  {
    id: "n1",
    title: "Deal approved",
    description: "Acme renewal was approved.",
    timestamp: "2m ago",
    read: false,
    actorInitials: "JD",
  },
  {
    id: "n2",
    title: "System update",
    description: "Maintenance completed.",
    timestamp: "1h ago",
    read: true,
  },
]

describe("NotificationListView", () => {
  it("renders all notifications by default with unread count, New badge, and fallback initials", async () => {
    const user = userEvent.setup()
    const onSelectNotification = vi.fn()
    const onMarkAllRead = vi.fn()
    const onClose = vi.fn()

    render(
      <NotificationListView
        notifications={notifications}
        onSelectNotification={onSelectNotification}
        onMarkAllRead={onMarkAllRead}
        onClose={onClose}
      />
    )

    expect(screen.getByRole("heading", { name: "Notifications" })).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "All (2)" })).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Unread (1)" })).toBeInTheDocument()
    expect(screen.getByText("Deal approved")).toBeInTheDocument()
    expect(screen.getByText("System update")).toBeInTheDocument()
    expect(screen.getByText("New")).toBeInTheDocument()
    expect(screen.getByText("JD")).toBeInTheDocument()
    expect(screen.getByText("SY")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Deal approved/i }))
    expect(onSelectNotification).toHaveBeenCalledWith(notifications[0])

    await user.click(screen.getByRole("button", { name: "Mark all read" }))
    expect(onMarkAllRead).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Close notifications" }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("filters to unread notifications when Unread tab is selected", async () => {
    const user = userEvent.setup()
    render(
      <NotificationListView
        notifications={notifications}
        onSelectNotification={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    )

    await user.click(screen.getByRole("tab", { name: "Unread (1)" }))
    expect(screen.getByText("Deal approved")).toBeInTheDocument()
    expect(screen.queryByText("System update")).not.toBeInTheDocument()
  })

  it("shows empty messages and hides Mark all read when no unread notifications exist", async () => {
    const user = userEvent.setup()
    const readOnly: NotificationItem[] = [notifications[1]]

    const { rerender } = render(
      <NotificationListView
        notifications={readOnly}
        onSelectNotification={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    )

    expect(screen.queryByRole("button", { name: "Mark all read" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Unread (0)" }))
    expect(screen.getByText("All caught up")).toBeInTheDocument()
    expect(screen.getByText("You have no unread notifications.")).toBeInTheDocument()

    rerender(
      <NotificationListView
        notifications={[]}
        onSelectNotification={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    )
    await user.click(screen.getByRole("tab", { name: "All (0)" }))
    expect(screen.getByText("No notifications to display.")).toBeInTheDocument()
  })

  it("renders back button when onBack is provided", async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()

    render(
      <NotificationListView
        notifications={[]}
        onSelectNotification={vi.fn()}
        onMarkAllRead={vi.fn()}
        onBack={onBack}
      />
    )

    await user.click(screen.getByRole("button", { name: "Back to workspace" }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })
})
