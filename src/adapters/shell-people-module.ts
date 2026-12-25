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
    {
      id: "time-attendance",
      label: "Time & Attendance",
      defaultOpen: true,
      items: [
        {
          id: "shifts-schedules",
          label: "Shifts & Schedules",
          icon: "clock",
          description: "Shift definitions and work schedule pattern templates",
        },
        {
          id: "roster",
          label: "Roster & Assignments",
          icon: "calendar",
          description:
            "Worker schedule assignments, resolved calendar, and team shift roster",
        },
      ],
    },
    {
      id: "leave",
      label: "Leave",
      defaultOpen: true,
      items: [
        {
          id: "leave-requests",
          label: "Leave Requests",
          icon: "inbox",
          description: "Submit, preview, approve, and track employee leave",
        },
        {
          id: "leave-balances",
          label: "Leave Balances",
          icon: "wallet",
          description: "Employee leave entitlements, accruals, adjustments & ledger",
        },
        {
          id: "leave-setup",
          label: "Leave Setup",
          icon: "settings",
          description: "Leave types, accrual policies, tenure rules & workflows",
        },
      ],
    },
  ],
}
