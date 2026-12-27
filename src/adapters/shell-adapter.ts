import { simulateLatency } from "@/adapters/delay"
import { MORE_MOCK_MODULES } from "@/adapters/shell-mock-more-modules"
import { INITIAL_NOTIFICATIONS } from "@/adapters/shell-mock-notifications"
import { PRIMARY_MOCK_MODULES } from "@/adapters/shell-mock-primary-modules"
import type { ModuleConfig, NotificationItem, ShellBootstrapData } from "@/adapters/types"

export interface IShellAdapter {
  getBootstrapData(): Promise<ShellBootstrapData>
  getNotifications(): Promise<NotificationItem[]>
  markNotificationRead(notificationId: string): Promise<void>
  markAllNotificationsRead(): Promise<void>
}

const MOCK_MODULES: ModuleConfig[] = [...PRIMARY_MOCK_MODULES, ...MORE_MOCK_MODULES]

export class MockShellAdapter implements IShellAdapter {
  private notifications: NotificationItem[] = structuredClone(INITIAL_NOTIFICATIONS)

  async getBootstrapData(): Promise<ShellBootstrapData> {
    await simulateLatency(520)
    return {
      tenant: {
        id: "northwind-retail",
        name: "Northwind Retail",
        brandInitial: "B",
        authorizedModulesCount: MOCK_MODULES.length,
      },
      user: {
        id: "user-ml",
        name: "Morgan Lee",
        email: "morgan.lee@northwind.example",
        initials: "ML",
        role: "Operations Director",
      },
      defaultModuleId: "workflows",
      uiConfig: {
        showMobileTabsWhenSingle: false,
      },
      modules: MOCK_MODULES,
      quickActions: [
        {
          id: "action-toggle-theme",
          label: "Toggle Dark / Light Mode",
          group: "Quick Actions",
          icon: "sparkles",
          actionType: "toggle-theme",
        },
        {
          id: "action-open-notifications",
          label: "Open Notifications",
          group: "Quick Actions",
          icon: "bell",
          actionType: "open-notifications",
        },
        {
          id: "action-open-chat",
          label: "Jump to Team Chat",
          group: "Quick Actions",
          icon: "message-square",
          targetPath: "/chat",
        },
        {
          id: "action-open-files",
          label: "Open Files Drive",
          group: "Quick Actions",
          icon: "folder",
          targetPath: "/files",
        },
        {
          id: "action-open-profile",
          label: "Open My Profile",
          group: "Quick Actions",
          icon: "user-check",
          targetPath: "/profile",
        },
        {
          id: "action-open-people",
          label: "Open People Directory",
          group: "Quick Actions",
          icon: "users",
          targetPath: "/people/persons",
        },
        {
          id: "action-open-workers",
          label: "Open Workers & Engagements",
          group: "Quick Actions",
          icon: "briefcase",
          targetPath: "/people/workers",
        },
        {
          id: "action-open-approvals-awaiting",
          label: "Open Approvals — Awaiting My Action",
          group: "Quick Actions",
          icon: "check-circle",
          targetPath: "/approvals/awaiting",
        },
        {
          id: "action-open-approvals-my-tasks",
          label: "Open Approvals — My Tasks",
          group: "Quick Actions",
          icon: "file-text",
          targetPath: "/approvals/my-tasks",
        },
        {
          id: "action-open-workflow-definitions",
          label: "Open Workflow Definitions",
          group: "Quick Actions",
          icon: "workflow",
          targetPath: "/workflows/definitions",
        },
        {
          id: "action-open-workflow-running",
          label: "Open Running Workflows",
          group: "Quick Actions",
          icon: "play",
          targetPath: "/workflows/running",
        },
      ],
    }
  }

  async getNotifications(): Promise<NotificationItem[]> {
    await simulateLatency(220)
    return structuredClone(this.notifications)
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    this.notifications = this.notifications.map((item) =>
      item.id === notificationId ? { ...item, read: true } : item
    )
  }

  async markAllNotificationsRead(): Promise<void> {
    this.notifications = this.notifications.map((item) =>
      item.read ? item : { ...item, read: true }
    )
  }
}
