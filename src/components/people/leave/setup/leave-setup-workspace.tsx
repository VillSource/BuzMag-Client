import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { LeavePoliciesTab } from "@/components/people/leave/setup/leave-policies-tab"
import { LeaveTypesTab } from "@/components/people/leave/setup/leave-types-tab"
import { LeaveWorkflowBindingsTab } from "@/components/people/leave/setup/leave-workflow-bindings-tab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function LeaveSetupWorkspace() {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={tPeople("people.text_6c382db866")}
        description={tPeople("people.text_2685ba65c4")}
      />
      <Tabs defaultValue="types" className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden">
        <div className="border-b px-4 py-2 sm:px-6">
          <TabsList>
            <TabsTrigger value="types">{tPeople("people.text_49abdfd679")}</TabsTrigger>
            <TabsTrigger value="policies">{tPeople("people.text_9c8134dfc2")}</TabsTrigger>
            <TabsTrigger value="workflows">{tPeople("people.text_bbd06aadcc")}</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="types" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <LeaveTypesTab />
        </TabsContent>
        <TabsContent value="policies" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <LeavePoliciesTab />
        </TabsContent>
        <TabsContent value="workflows" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <LeaveWorkflowBindingsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
