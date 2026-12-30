import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  DelegationTypesPanel,
  DocumentTypesPanel,
  FunctionTypesPanel,
  JobLevelCategoriesPanel,
} from "@/components/organization/configurations/reference-types-panels"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type ReferenceTypesTab = "functions" | "categories" | "documents" | "delegations"

export function ReferenceTypesWorkspace({
  initialTab = "functions",
}: Readonly<{
  initialTab?: ReferenceTypesTab
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tab, setTab] = React.useState<ReferenceTypesTab>(initialTab)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.k5f88430900", { defaultValue: "Reference Types" })}
        description={_adminOrgT("organization.text.keea052d7b1", {
          defaultValue:
            "Inspect system-defined accounting functions, job level categories, document types, and delegation types.",
        })}
      />
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as ReferenceTypesTab)}
        className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden"
      >
        <div className="overflow-x-auto border-b px-3 py-2 md:px-6">
          <TabsList>
            <TabsTrigger value="functions">
              {_adminOrgT("organization.text.k5b51ae5c38", { defaultValue: "Function Types" })}
            </TabsTrigger>
            <TabsTrigger value="categories">
              {_adminOrgT("organization.text.k0278c839db", {
                defaultValue: "Job Level Categories",
              })}
            </TabsTrigger>
            <TabsTrigger value="documents">
              {_adminOrgT("organization.text.kb3c8a1c8fb", { defaultValue: "Document Types" })}
            </TabsTrigger>
            <TabsTrigger value="delegations">
              {_adminOrgT("organization.text.k2e421fb91c", { defaultValue: "Delegation Types" })}
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="functions" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <FunctionTypesPanel />
        </TabsContent>
        <TabsContent value="categories" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <JobLevelCategoriesPanel />
        </TabsContent>
        <TabsContent value="documents" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DocumentTypesPanel />
        </TabsContent>
        <TabsContent value="delegations" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DelegationTypesPanel />
        </TabsContent>
      </Tabs>
    </div>
  )
}
