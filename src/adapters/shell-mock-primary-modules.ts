import { APPROVALS_MODULE } from "@/adapters/shell-approvals-module"
import { ORGANIZATION_MODULE } from "@/adapters/shell-organization-module"
import { PEOPLE_MODULE } from "@/adapters/shell-people-module"
import { WORKFLOWS_MODULE } from "@/adapters/shell-workflows-module"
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
    mobileDockOrder: 5,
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
  APPROVALS_MODULE,
  PEOPLE_MODULE,
  ORGANIZATION_MODULE,
  WORKFLOWS_MODULE,
]
