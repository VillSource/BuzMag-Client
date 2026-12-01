import { simulateLatency } from "@/adapters/delay"
import type {
  ModuleConfig,
  NotificationItem,
  ShellBootstrapData,
} from "@/adapters/types"

export interface IShellAdapter {
  getBootstrapData(): Promise<ShellBootstrapData>
  getNotifications(): Promise<NotificationItem[]>
  markNotificationRead(notificationId: string): Promise<void>
  markAllNotificationsRead(): Promise<void>
}

const MOCK_MODULES: ModuleConfig[] = [
  {
    id: "chat",
    name: "Chat",
    icon: "message-square",
    category: "workspace",
    showInMobileDock: true,
    mobileDockOrder: 1,
    fullWorkspace: true,
    routePath: "/chat",
    sections: [
      {
        id: "messages",
        label: "Messages",
        defaultOpen: true,
        items: [{ id: "inbox", label: "Inbox", icon: "inbox" }],
      },
    ],
  },
  {
    id: "people",
    name: "People",
    icon: "users",
    category: "workspace",
    badgeCount: 3,
    showInMobileDock: true,
    mobileDockOrder: 2,
    sections: [
      {
        id: "directory",
        label: "Directory",
        defaultOpen: true,
        items: [
          {
            id: "members",
            label: "Members",
            icon: "users",
            badgeCount: 3,
            description: "Active team directory and role assignments",
          },
          {
            id: "teams",
            label: "Teams",
            icon: "layers",
            description: "Functional squads and reporting groups",
          },
          {
            id: "contractors",
            label: "Contractors",
            icon: "briefcase",
            description: "External consultants and temporary accounts",
          },
          {
            id: "departments",
            label: "Departments",
            icon: "building-2",
            description: "Organizational units and cost center owners",
          },
          {
            id: "org-chart",
            label: "Org Chart",
            icon: "git-branch",
            description: "Reporting hierarchy and team leads",
          },
          {
            id: "compensation",
            label: "Compensation",
            icon: "wallet",
            description: "Bands, review cycles, and payroll groups",
          },
          {
            id: "compliance",
            label: "Compliance",
            icon: "shield",
            description: "Training status and mandatory acknowledgements",
          },
        ],
      },
      {
        id: "lifecycle",
        label: "Lifecycle",
        defaultOpen: true,
        items: [
          {
            id: "onboarding",
            label: "Onboarding",
            icon: "check-circle",
            description: "New hire checklists and equipment tracking",
          },
          {
            id: "time-off",
            label: "Time Off",
            icon: "calendar",
            description: "Leave requests and team availability",
          },
        ],
      },
      {
        id: "access",
        label: "Access",
        defaultOpen: false,
        items: [
          {
            id: "invitations",
            label: "Invitations",
            icon: "user-check",
            description: "Pending workspace invites",
          },
        ],
      },
    ],
  },
  {
    id: "organization",
    name: "Organization",
    icon: "building-2",
    category: "pinned",
    sections: [
      {
        id: "structure",
        label: "Structure",
        defaultOpen: true,
        items: [
          { id: "overview", label: "Overview", icon: "building-2" },
          { id: "departments", label: "Departments", icon: "folder" },
          { id: "locations", label: "Locations", icon: "globe" },
        ],
      },
      {
        id: "governance",
        label: "Governance",
        defaultOpen: true,
        items: [
          { id: "policies", label: "Policies", icon: "file-text" },
          { id: "compliance", label: "Compliance", icon: "shield" },
          { id: "audit-log", label: "Audit Log", icon: "activity" },
        ],
      },
      {
        id: "assets",
        label: "Assets",
        defaultOpen: false,
        items: [
          { id: "licenses", label: "Licenses", icon: "key" },
          { id: "vendors", label: "Vendors", icon: "briefcase" },
        ],
      },
      {
        id: "security",
        label: "Security",
        defaultOpen: false,
        items: [
          { id: "sso", label: "Single Sign-On", icon: "lock" },
          { id: "domains", label: "Verified Domains", icon: "globe" },
          { id: "api-keys", label: "API Keys", icon: "key" },
        ],
      },
    ],
  },
  {
    id: "workflows",
    name: "Workflows",
    icon: "workflow",
    category: "pinned",
    showInMobileDock: true,
    mobileDockOrder: 3,
    sections: [
      {
        id: "common",
        label: "Common",
        defaultOpen: true,
        items: [
          {
            id: "definitions",
            label: "Definitions",
            icon: "git-branch",
            description: "Automated workflow blueprints and version history",
          },
          {
            id: "running",
            label: "Running",
            icon: "play",
            description: "Live workflow executions and real-time logs",
          },
        ],
      },
      {
        id: "admin",
        label: "Admin",
        defaultOpen: true,
        items: [
          {
            id: "labels",
            label: "Labels",
            icon: "tag",
            description: "Workflow classification tags and metadata",
          },
          {
            id: "assignment",
            label: "Assignment",
            icon: "user-check",
            description: "Approval routing and ownership rules",
          },
        ],
      },
    ],
  },
  {
    id: "settings",
    name: "Settings",
    icon: "settings",
    category: "more",
    sections: [
      {
        id: "general",
        label: "General",
        defaultOpen: true,
        items: [
          { id: "workspace", label: "Workspace Profile", icon: "settings" },
          { id: "notifications", label: "Notification Rules", icon: "bell" },
        ],
      },
      {
        id: "developer",
        label: "Developer",
        defaultOpen: true,
        items: [
          { id: "webhooks", label: "Webhooks", icon: "plug" },
          { id: "tokens", label: "Access Tokens", icon: "key" },
        ],
      },
    ],
  },
  {
    id: "admin-console",
    name: "Admin Console",
    icon: "shield",
    category: "more",
    sections: [
      {
        id: "controls",
        label: "Controls",
        defaultOpen: true,
        items: [
          { id: "roles", label: "Roles & Permissions", icon: "lock" },
          { id: "sessions", label: "Active Sessions", icon: "activity" },
        ],
      },
    ],
  },
  {
    id: "dashboard",
    name: "Dashboard",
    icon: "layout-grid",
    category: "more",
    badgeCount: 4,
    sections: [
      {
        id: "views",
        label: "Views",
        defaultOpen: true,
        items: [
          { id: "executive", label: "Executive Summary", icon: "layout-grid" },
          { id: "operations", label: "Operations", icon: "activity" },
          { id: "alerts", label: "Live Alerts", icon: "bell", badgeCount: 4 },
        ],
      },
    ],
  },
  {
    id: "sales-crm",
    name: "Sales & CRM",
    icon: "handshake",
    category: "more",
    badgeCount: 1,
    sections: [
      {
        id: "pipeline",
        label: "Pipeline",
        defaultOpen: true,
        items: [
          { id: "deals", label: "Deals", icon: "handshake", badgeCount: 1 },
          { id: "accounts", label: "Accounts", icon: "building-2" },
        ],
      },
      {
        id: "outreach",
        label: "Outreach",
        defaultOpen: true,
        items: [
          { id: "campaigns", label: "Campaigns", icon: "sparkles" },
          { id: "quotes", label: "Quotes", icon: "file-text" },
        ],
      },
    ],
  },
  {
    id: "inventory",
    name: "Inventory",
    icon: "package",
    category: "more",
    sections: [
      {
        id: "stock",
        label: "Stock",
        defaultOpen: true,
        items: [
          { id: "catalog", label: "Product Catalog", icon: "package" },
          { id: "warehouses", label: "Warehouses", icon: "building-2" },
        ],
      },
    ],
  },
  {
    id: "billing",
    name: "Billing & Finance",
    icon: "wallet",
    category: "more",
    sections: [
      {
        id: "ledger",
        label: "Ledger",
        defaultOpen: true,
        items: [
          { id: "invoices", label: "Invoices", icon: "file-text" },
          { id: "subscriptions", label: "Subscriptions", icon: "wallet" },
        ],
      },
    ],
  },
  {
    id: "analytics",
    name: "Analytics",
    icon: "bar-chart-3",
    category: "more",
    sections: [
      {
        id: "reports",
        label: "Reports",
        defaultOpen: true,
        items: [
          { id: "funnels", label: "Funnels", icon: "bar-chart-3" },
          { id: "exports", label: "Scheduled Exports", icon: "file-text" },
        ],
      },
    ],
  },
  {
    id: "support",
    name: "Support Desk",
    icon: "life-buoy",
    category: "more",
    sections: [
      {
        id: "tickets",
        label: "Tickets",
        defaultOpen: true,
        items: [
          { id: "queue", label: "Open Queue", icon: "inbox" },
          { id: "sla", label: "SLA Rules", icon: "activity" },
        ],
      },
    ],
  },
  {
    id: "integrations",
    name: "Integrations",
    icon: "plug",
    category: "more",
    sections: [
      {
        id: "connectors",
        label: "Connectors",
        defaultOpen: true,
        items: [
          { id: "installed", label: "Installed Apps", icon: "plug" },
          { id: "marketplace", label: "Directory", icon: "globe" },
        ],
      },
    ],
  },
]

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Workflow v3 published",
    description: "Definition wf-a75e712b moved to Active in Northwind Retail.",
    timestamp: "2m ago",
    read: false,
    moduleId: "workflows",
    menuId: "definitions",
    actorInitials: "AK",
  },
  {
    id: "notif-2",
    title: "New message in #retail-ops",
    description: "Sara Lin shared Q4 rollout checklist.pdf and mentioned you.",
    timestamp: "9m ago",
    read: false,
    moduleId: "chat",
    actorInitials: "SL",
  },
  {
    id: "notif-3",
    title: "3 onboarding approvals waiting",
    description: "People directory has 3 pending member verification requests.",
    timestamp: "24m ago",
    read: false,
    moduleId: "people",
    menuId: "members",
    actorInitials: "HR",
  },
  {
    id: "notif-4",
    title: "Workflow assignment updated",
    description: "Escalation policy assigned to Operations Lead group.",
    timestamp: "1h ago",
    read: false,
    moduleId: "workflows",
    menuId: "assignment",
    actorInitials: "ML",
  },
  {
    id: "notif-5",
    title: "Enterprise deal stage changed",
    description: "Apex Logistics moved to Final Review in Sales & CRM.",
    timestamp: "2h ago",
    read: false,
    moduleId: "sales-crm",
    menuId: "deals",
    actorInitials: "JR",
  },
  {
    id: "notif-6",
    title: "Dashboard threshold alert",
    description: "Checkout latency spiked above 450ms in US-West region.",
    timestamp: "3h ago",
    read: false,
    moduleId: "dashboard",
    menuId: "alerts",
    actorInitials: "SY",
  },
  {
    id: "notif-7",
    title: "Running workflow completed",
    description: "Nightly inventory sync finished with 0 warnings.",
    timestamp: "4h ago",
    read: false,
    moduleId: "workflows",
    menuId: "running",
    actorInitials: "SY",
  },
  {
    id: "notif-8",
    title: "Label taxonomy updated",
    description: "Added priority-high label to Workflow Admin.",
    timestamp: "5h ago",
    read: false,
    moduleId: "workflows",
    menuId: "labels",
    actorInitials: "DK",
  },
  {
    id: "notif-9",
    title: "SSO certificate renewal reminder",
    description: "Organization SAML certificate expires in 30 days.",
    timestamp: "Yesterday",
    read: false,
    moduleId: "organization",
    menuId: "sso",
    actorInitials: "IT",
  },
  {
    id: "notif-10",
    title: "Weekly analytics export ready",
    description: "Funnel performance report is available for download.",
    timestamp: "Yesterday",
    read: false,
    moduleId: "analytics",
    menuId: "exports",
    actorInitials: "BI",
  },
  {
    id: "notif-11",
    title: "Webhook delivery recovered",
    description: "Order fulfillment endpoint returned 200 OK.",
    timestamp: "2d ago",
    read: true,
    moduleId: "settings",
    menuId: "webhooks",
    actorInitials: "SY",
  },
]

export class MockShellAdapter implements IShellAdapter {
  private notifications: NotificationItem[] = INITIAL_NOTIFICATIONS.map((item) => ({
    ...item,
  }))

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
      ],
    }
  }

  async getNotifications(): Promise<NotificationItem[]> {
    await simulateLatency(220)
    return this.notifications.map((item) => ({ ...item }))
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    this.notifications = this.notifications.map((item) =>
      item.id === notificationId ? { ...item, read: true } : item
    )
  }

  async markAllNotificationsRead(): Promise<void> {
    this.notifications = this.notifications.map((item) => ({
      ...item,
      read: true,
    }))
  }
}
