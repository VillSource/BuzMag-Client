import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import { UomConversionsTab } from "@/components/admin-console/master-data/uom/uom-conversions-tab"
import { UomTab } from "@/components/admin-console/master-data/uom/uom-tab"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type UomTabKey = "units" | "conversions"

export function UomWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tab, setTab] = React.useState<UomTabKey>("units")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.k41381a82cd", { defaultValue: "Units of Measure" })}
        description={_adminOrgT("adminConsole.text.kb75c1e7ad6", {
          defaultValue: "Manage measurement units and conversion factors.",
        })}
        action={<SeedDefaultsButton />}
      />

      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as UomTabKey)}>
          <TabsList>
            <TabsTrigger value="units">
              {_adminOrgT("adminConsole.text.k41381a82cd", { defaultValue: "Units of Measure" })}
            </TabsTrigger>
            <TabsTrigger value="conversions">
              {_adminOrgT("adminConsole.text.kb08eaadf77", { defaultValue: "Conversions" })}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="md:hidden">
          <SeedDefaultsButton compact />
        </div>
      </div>

      {tab === "units" && <UomTab />}
      {tab === "conversions" && <UomConversionsTab />}
    </div>
  )
}
