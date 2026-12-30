import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CountriesTab } from "@/components/admin-console/master-data/geography/countries-tab"
import { LanguagesTab } from "@/components/admin-console/master-data/geography/languages-tab"
import { RegionsTab } from "@/components/admin-console/master-data/geography/regions-tab"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type GeographyTab = "countries" | "regions" | "languages"

export function GeographyWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tab, setTab] = React.useState<GeographyTab>("countries")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.k77fc6221d7", { defaultValue: "Geography" })}
        description={_adminOrgT("adminConsole.text.ka54607b8ca", {
          defaultValue: "View ISO countries and languages, and manage regional subdivisions.",
        })}
        action={<SeedDefaultsButton />}
      />

      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as GeographyTab)}>
          <TabsList>
            <TabsTrigger value="countries">
              {_adminOrgT("adminConsole.text.k8467c0d99c", { defaultValue: "Countries" })}
            </TabsTrigger>
            <TabsTrigger value="regions">
              {_adminOrgT("adminConsole.text.k0397112325", { defaultValue: "Regions" })}
            </TabsTrigger>
            <TabsTrigger value="languages">
              {_adminOrgT("adminConsole.text.kdb07be1844", { defaultValue: "Languages" })}
            </TabsTrigger>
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
