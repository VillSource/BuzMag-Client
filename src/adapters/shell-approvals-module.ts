import type { ModuleConfig } from "@/adapters/types"

export const APPROVALS_MODULE: ModuleConfig = {
  id: "approvals",
  name: "Approvals",
  icon: "inbox",
  category: "pinned",
  showInMobileDock: true,
  mobileDockOrder: 2,
  sections: [
    {
      id: "tasks",
      label: "Approval Workflow",
      defaultOpen: true,
      items: [
        {
          id: "awaiting",
          label: "Inbox",
          icon: "inbox",
          description: "Pending document assignments waiting for your review and decision",
        },
        {
          id: "reviewed",
          label: "Reviewed",
          icon: "archive",
          description: "See your past decisions and the current status of each document",
        },
        {
          id: "my-tasks",
          label: "Sent",
          icon: "file-text",
          description: "Track approval progress and history for documents you own or started",
        },
        {
          id: "submitted-for-me",
          label: "Delegated",
          icon: "users",
          description: "Track documents others submitted on your behalf",
        },
      ],
    },
  ],
}
