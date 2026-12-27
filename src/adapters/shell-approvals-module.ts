import type { ModuleConfig } from "@/adapters/types"

export const APPROVALS_MODULE: ModuleConfig = {
  id: "approvals",
  name: "Approvals",
  icon: "check-circle",
  category: "pinned",
  showInMobileDock: true,
  mobileDockOrder: 2,
  sections: [
    {
      id: "tasks",
      label: "Tasks",
      defaultOpen: true,
      items: [
        {
          id: "awaiting",
          label: "Awaiting My Action",
          icon: "inbox",
          description: "Pending document assignments waiting for your review and decision",
        },
        {
          id: "my-tasks",
          label: "My Tasks",
          icon: "file-text",
          description: "Track approval progress and history for documents you own or started",
        },
      ],
    },
  ],
}
