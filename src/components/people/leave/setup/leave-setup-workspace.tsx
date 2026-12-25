import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { LeavePoliciesTab } from "@/components/people/leave/setup/leave-policies-tab"
import { LeaveTypesTab } from "@/components/people/leave/setup/leave-types-tab"
import { LeaveWorkflowBindingsTab } from "@/components/people/leave/setup/leave-workflow-bindings-tab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function LeaveSetupWorkspace() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title="Leave Setup"
        description="Configure leave types, accrual policies, tenure rules, and Elsa approval workflows"
      />
      <Tabs
        defaultValue="types"
        className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden"
      >
        <div className="border-b px-4 py-2 sm:px-6">
          <TabsList>
            <TabsTrigger value="types">Leave Types</TabsTrigger>
            <TabsTrigger value="policies">Leave Policies</TabsTrigger>
            <TabsTrigger value="workflows">Workflow Bindings</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          value="types"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <LeaveTypesTab />
        </TabsContent>
        <TabsContent
          value="policies"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <LeavePoliciesTab />
        </TabsContent>
        <TabsContent
          value="workflows"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <LeaveWorkflowBindingsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
