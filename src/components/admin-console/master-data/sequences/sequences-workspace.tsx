import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { DocumentTypesTab } from "@/components/admin-console/master-data/sequences/document-types-tab"
import { SequenceRulesTab } from "@/components/admin-console/master-data/sequences/sequence-rules-tab"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type SequencesTabKey = "rules" | "document-types"

export function SequencesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tab, setTab] = React.useState<SequencesTabKey>("rules")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.k95718ded16", { defaultValue: "Number Sequences" })}
        description={_adminOrgT("adminConsole.text.k421de66e3a", {
          defaultValue:
            "Configure document numbering rules, inspect counters, and browse registered document types.",
        })}
        action={<SeedDefaultsButton />}
      />

      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as SequencesTabKey)}>
          <TabsList>
            <TabsTrigger value="rules">
              {_adminOrgT("adminConsole.text.kc924d42c72", { defaultValue: "Sequence Rules" })}
            </TabsTrigger>
            <TabsTrigger value="document-types">
              {_adminOrgT("adminConsole.text.kb3c8a1c8fb", { defaultValue: "Document Types" })}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="md:hidden">
          <SeedDefaultsButton compact />
        </div>
      </div>

      {tab === "rules" && <SequenceRulesTab />}
      {tab === "document-types" && <DocumentTypesTab />}
    </div>
  )
}
