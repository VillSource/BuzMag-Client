import type { ModuleConfig } from "@/adapters/types"

export const MORE_MOCK_MODULES: ModuleConfig[] = [
  {
    id: "profile",
    name: "My Profile",
    icon: "user-check",
    category: "more",
    fullWorkspace: true,
    routePath: "/profile",
    sections: [
      {
        id: "account",
        label: "Account",
        defaultOpen: true,
        items: [
          {
            id: "overview",
            label: "My Profile",
            icon: "user-check",
            description: "Personal details, employment info, and security settings",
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
        id: "identity",
        label: "Identity",
        defaultOpen: true,
        items: [
          {
            id: "users",
            label: "Users",
            icon: "users",
            description: "Manage user accounts, status, and role assignments",
          },
          {
            id: "roles",
            label: "Roles",
            icon: "lock",
            description: "Manage roles and permission policies",
          },
          {
            id: "groups",
            label: "Groups",
            icon: "layers",
            description: "Manage groups, default memberships, and group roles",
          },
        ],
      },
      {
        id: "controls",
        label: "Controls",
        defaultOpen: true,
        items: [
          {
            id: "sessions",
            label: "Active Sessions",
            icon: "activity",
            description: "Monitor active tenant sessions and revoke access",
          },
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
