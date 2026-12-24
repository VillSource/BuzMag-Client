import * as React from "react"
import { DocumentTypesTab } from "@/components/admin-console/master-data/sequences/document-types-tab"
import { SequenceRulesTab } from "@/components/admin-console/master-data/sequences/sequence-rules-tab"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type SequencesTabKey = "rules" | "document-types"

export function SequencesWorkspace() {
  const [tab, setTab] = React.useState<SequencesTabKey>("rules")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title="Number Sequences"
        description="Configure document numbering rules, inspect counters, and browse registered document types."
        action={<SeedDefaultsButton />}
      />

      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as SequencesTabKey)}>
          <TabsList>
            <TabsTrigger value="rules">Sequence Rules</TabsTrigger>
            <TabsTrigger value="document-types">Document Types</TabsTrigger>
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
