import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { ScheduleTemplatesTab } from "@/components/people/time-attendance/schedule-templates-tab"
import { ShiftsTab } from "@/components/people/time-attendance/shifts-tab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function ShiftsSchedulesWorkspace() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Shifts & Schedules"
        description="Define shift timings, half-day splits, and reusable work schedule templates"
      />
      <Tabs
        defaultValue="shifts"
        className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden"
      >
        <div className="border-b px-4 py-2 sm:px-6">
          <TabsList>
            <TabsTrigger value="shifts">Shift Definitions</TabsTrigger>
            <TabsTrigger value="templates">Work Schedule Templates</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          value="shifts"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <ShiftsTab />
        </TabsContent>
        <TabsContent
          value="templates"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <ScheduleTemplatesTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
