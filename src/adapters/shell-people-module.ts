import type { ModuleConfig } from "@/adapters/types"

export const PEOPLE_MODULE: ModuleConfig = {
  id: "people",
  name: "People",
  icon: "users",
  category: "workspace",
  showInMobileDock: true,
  mobileDockOrder: 2,
  sections: [
    {
      id: "workforce-core",
      label: "People Core",
      defaultOpen: true,
      items: [
        {
          id: "persons",
          label: "Persons",
          icon: "users",
          description:
            "Workforce person profiles, contact directory, and PDPA records",
        },
        {
          id: "workers",
          label: "Workers",
          icon: "briefcase",
          description:
            "Per-company work relationships, lifecycle, seats, and costing",
        },
        {
          id: "transactions",
          label: "Transactions",
          icon: "activity",
          description: "Immutable bitemporal workforce transaction ledger",
        },
      ],
    },
  ],
}
