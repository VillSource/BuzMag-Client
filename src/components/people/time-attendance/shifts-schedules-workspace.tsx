import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { ScheduleTemplatesTab } from "@/components/people/time-attendance/schedule-templates-tab"
import { ShiftsTab } from "@/components/people/time-attendance/shifts-tab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function ShiftsSchedulesWorkspace() {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={tPeople("people.text_d91a700701")}
        description={tPeople("people.text_465752bf2f")}
      />
      <Tabs defaultValue="shifts" className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden">
        <div className="border-b px-4 py-2 sm:px-6">
          <TabsList>
            <TabsTrigger value="shifts">{tPeople("people.text_1ba1cea224")}</TabsTrigger>
            <TabsTrigger value="templates">{tPeople("people.text_6b71862785")}</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="shifts" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <ShiftsTab />
        </TabsContent>
        <TabsContent value="templates" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <ScheduleTemplatesTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
