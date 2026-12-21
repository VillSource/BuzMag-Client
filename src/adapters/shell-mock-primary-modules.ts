import { ORGANIZATION_MODULE } from "@/adapters/shell-organization-module"
import { PEOPLE_MODULE } from "@/adapters/shell-people-module"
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
  PEOPLE_MODULE,
  ORGANIZATION_MODULE,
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
