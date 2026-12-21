import { JobFamiliesTab } from "@/components/organization/jobs/job-families-tab"
import { JobGradesTab } from "@/components/organization/jobs/job-grades-tab"
import { JobsTab } from "@/components/organization/jobs/jobs-tab"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { UnitTypesTab } from "@/components/organization/units/unit-types-tab"

export function UnitTypesWorkspace() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Unit Types"
        description="Configure organization unit hierarchy types, codes, and structural levels."
      />
      <UnitTypesTab />
    </div>
  )
}

export function JobFamiliesWorkspace() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Job Families"
        description="Configure functional job family lookup tables used to group standardized jobs."
      />
      <JobFamiliesTab />
    </div>
  )
}

export function JobGradesWorkspace() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Job Grades"
        description="Configure seniority job grades, authority rank order, and level categories."
      />
      <JobGradesTab />
    </div>
  )
}

export function JobsWorkspace() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Jobs"
        description="Manage standardized job catalog templates linked to job families and seniority grades."
      />
      <JobsTab />
    </div>
  )
}
