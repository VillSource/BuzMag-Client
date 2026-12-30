import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { JobFamiliesTab } from "@/components/organization/jobs/job-families-tab"
import { JobGradesTab } from "@/components/organization/jobs/job-grades-tab"
import { JobsTab } from "@/components/organization/jobs/jobs-tab"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { UnitTypesTab } from "@/components/organization/units/unit-types-tab"

export function UnitTypesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.k663dc7d0e4", { defaultValue: "Unit Types" })}
        description={_adminOrgT("organization.text.k462233b28c", {
          defaultValue:
            "Configure organization unit hierarchy types, codes, and structural levels.",
        })}
      />
      <UnitTypesTab />
    </div>
  )
}

export function JobFamiliesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.k1ded5de244", { defaultValue: "Job Families" })}
        description={_adminOrgT("organization.text.k3e5471e527", {
          defaultValue:
            "Configure functional job family lookup tables used to group standardized jobs.",
        })}
      />
      <JobFamiliesTab />
    </div>
  )
}

export function JobGradesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.k1231917ec3", { defaultValue: "Job Grades" })}
        description={_adminOrgT("organization.text.k2a42afe994", {
          defaultValue:
            "Configure seniority job grades, authority rank order, and level categories.",
        })}
      />
      <JobGradesTab />
    </div>
  )
}

export function JobsWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.k437736fdb5", { defaultValue: "Jobs" })}
        description={_adminOrgT("organization.text.k6e995440ad", {
          defaultValue:
            "Manage standardized job catalog templates linked to job families and seniority grades.",
        })}
      />
      <JobsTab />
    </div>
  )
}
