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
  const [tab, setTab] = React.useState<JobArchitectureTab>(initialTab)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Job Architecture"
        description="Standardize job templates, functional job families, and seniority grades."
      />
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as JobArchitectureTab)}
        className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden"
      >
        <div className="border-b px-3 py-2 md:px-6">
          <TabsList>
            <TabsTrigger value="jobs">Jobs</TabsTrigger>
            <TabsTrigger value="families">Job Families</TabsTrigger>
            <TabsTrigger value="grades">Job Grades</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          value="jobs"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <JobsTab />
        </TabsContent>
        <TabsContent
          value="families"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <JobFamiliesTab />
        </TabsContent>
        <TabsContent
          value="grades"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <JobGradesTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
