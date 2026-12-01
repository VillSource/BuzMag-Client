import type { ModuleConfig } from "@/adapters/types"

export const PRIMARY_MOCK_MODULES: ModuleConfig[] = [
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
    id: "files",
    name: "Files",
    icon: "folder",
    category: "workspace",
    showInMobileDock: true,
    mobileDockOrder: 4,
    fullWorkspace: true,
    routePath: "/files",
    sections: [
      {
        id: "resources",
        label: "Resources",
        defaultOpen: true,
        items: [{ id: "MyFiles", label: "My Files", icon: "folder" }],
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
]
