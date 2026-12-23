import type { ModuleConfig } from "@/adapters/types"

export const WORKFLOWS_MODULE: ModuleConfig = {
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
          description:
            "Elsa workflow blueprints, React Flow visual studio, and versions",
        },
        {
          id: "running",
          label: "Running",
          icon: "play",
          description:
            "Live workflow execution instances, status overlays, and step journal",
        },
      ],
    },
    {
      id: "admin",
      label: "Admin",
      defaultOpen: true,
      showMobileTabsWhenSingle: true,
      items: [
        {
          id: "labels",
          label: "Labels",
          icon: "tag",
          description: "Color-coded workflow classification tags and metadata",
        },
      ],
    },
  ],
}
