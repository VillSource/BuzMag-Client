import * as React from "react"
import { CountriesTab } from "@/components/admin-console/master-data/geography/countries-tab"
import { LanguagesTab } from "@/components/admin-console/master-data/geography/languages-tab"
import { RegionsTab } from "@/components/admin-console/master-data/geography/regions-tab"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type GeographyTab = "countries" | "regions" | "languages"

export function GeographyWorkspace() {
  const [tab, setTab] = React.useState<GeographyTab>("countries")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title="Geography"
        description="View ISO countries and languages, and manage regional subdivisions."
        action={<SeedDefaultsButton />}
      />

      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as GeographyTab)}
        >
          <TabsList>
            <TabsTrigger value="countries">Countries</TabsTrigger>
            <TabsTrigger value="regions">Regions</TabsTrigger>
            <TabsTrigger value="languages">Languages</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="md:hidden">
          <SeedDefaultsButton compact />
        </div>
      </div>

      {tab === "countries" && <CountriesTab />}
      {tab === "regions" && <RegionsTab />}
      {tab === "languages" && <LanguagesTab />}
    </div>
  )
}
