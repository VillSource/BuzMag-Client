import type { ModuleConfig } from "@/adapters/types"

export const ADMIN_CONSOLE_MODULE: ModuleConfig = {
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
    {
      id: "master-data",
      label: "Master data",
      defaultOpen: true,
      items: [
        {
          id: "geography",
          label: "Geography",
          icon: "globe",
          description: "Countries, regions, and languages",
        },
        {
          id: "currencies",
          label: "Currencies & Rates",
          icon: "wallet",
          description: "ISO currencies and exchange rates",
        },
        {
          id: "finance",
          label: "Tax & Payments",
          icon: "file-text",
          description: "Tax codes, payment terms, and payment methods",
        },
        {
          id: "uom",
          label: "Units of Measure",
          icon: "package",
          description: "Units of measure and conversion rules",
        },
        {
          id: "sequences",
          label: "Number Sequences",
          icon: "layers",
          description:
            "Document numbering rules, counters, and document types",
        },
        {
          id: "time-zones",
          label: "Time Zones",
          icon: "clock",
          description: "Canonical IANA time zones and UTC offsets",
        },
        {
          id: "holiday-calendars",
          label: "Holiday Calendars",
          icon: "calendar",
          description: "Country & company holiday calendars and yearly entries",
        },
      ],
    },
  ],
}
