import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { JobFamiliesTab } from "@/components/organization/jobs/job-families-tab"
import { JobGradesTab } from "@/components/organization/jobs/job-grades-tab"
import { JobsTab } from "@/components/organization/jobs/jobs-tab"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type JobArchitectureTab = "jobs" | "families" | "grades"

export function JobArchitectureWorkspace({
  initialTab = "jobs",
}: Readonly<{
  initialTab?: JobArchitectureTab
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tab, setTab] = React.useState<JobArchitectureTab>(initialTab)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.kad0a0d180e", { defaultValue: "Job Architecture" })}
        description={_adminOrgT("organization.text.k595cf3d8c0", {
          defaultValue: "Standardize job templates, functional job families, and seniority grades.",
        })}
      />
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as JobArchitectureTab)}
        className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden"
      >
        <div className="border-b px-3 py-2 md:px-6">
          <TabsList>
            <TabsTrigger value="jobs">
              {_adminOrgT("organization.text.k437736fdb5", { defaultValue: "Jobs" })}
            </TabsTrigger>
            <TabsTrigger value="families">
              {_adminOrgT("organization.text.k1ded5de244", { defaultValue: "Job Families" })}
            </TabsTrigger>
            <TabsTrigger value="grades">
              {_adminOrgT("organization.text.k1231917ec3", { defaultValue: "Job Grades" })}
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="jobs" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <JobsTab />
        </TabsContent>
        <TabsContent value="families" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <JobFamiliesTab />
        </TabsContent>
        <TabsContent value="grades" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <JobGradesTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
