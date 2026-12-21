import type { ModuleConfig } from "@/adapters/types"

export const ORGANIZATION_MODULE: ModuleConfig = {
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
        {
          id: "legal-entities",
          label: "Legal Entities",
          icon: "building-2",
          description: "Registered companies, profiles, and tax branches",
        },
        {
          id: "units",
          label: "Organization Units",
          icon: "git-branch",
          description: "Reporting hierarchy tree, units, and leadership chain",
        },
        {
          id: "cost-centers",
          label: "Cost Centers",
          icon: "wallet",
          description: "Accounting cost centers and posting controls",
        },
      ],
    },
    {
      id: "workforce",
      label: "Job & Positions",
      defaultOpen: true,
      items: [
        {
          id: "positions",
          label: "Positions",
          icon: "briefcase",
          description: "Position seats, reporting chains, and vacancies",
        },
        {
          id: "jobs",
          label: "Jobs",
          icon: "file-text",
          description: "Standardized job catalog linked to families and grades",
        },
      ],
    },
    {
      id: "configurations",
      label: "Configurations",
      defaultOpen: true,
      items: [
        {
          id: "unit-types",
          label: "Unit Types",
          icon: "tag",
          description: "Organization unit type levels and classifications",
        },
        {
          id: "job-families",
          label: "Job Families",
          icon: "layers",
          description: "Functional job family lookup definitions",
        },
        {
          id: "job-grades",
          label: "Job Grades",
          icon: "bar-chart-3",
          description: "Seniority job grades, rank order, and level categories",
        },
        {
          id: "reference-types",
          label: "Reference Types",
          icon: "settings",
          description:
            "System catalogs for function, level, document, and delegation types",
        },
      ],
    },
  ],
}
