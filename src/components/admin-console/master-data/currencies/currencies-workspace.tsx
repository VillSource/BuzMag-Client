import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CurrenciesTab } from "@/components/admin-console/master-data/currencies/currencies-tab"
import { ExchangeRatesTab } from "@/components/admin-console/master-data/currencies/exchange-rates-tab"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type CurrenciesTabKey = "currencies" | "rates"

export function CurrenciesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tab, setTab] = React.useState<CurrenciesTabKey>("currencies")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.ke7d098bb2f", { defaultValue: "Currencies & Rates" })}
        description={_adminOrgT("adminConsole.text.kc45aac495c", {
          defaultValue: "Browse ISO 4217 currencies and maintain tenant exchange rates.",
        })}
        action={<SeedDefaultsButton />}
      />

      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as CurrenciesTabKey)}>
          <TabsList>
            <TabsTrigger value="currencies">
              {_adminOrgT("adminConsole.text.ka68898efa4", { defaultValue: "Currencies" })}
            </TabsTrigger>
            <TabsTrigger value="rates">
              {_adminOrgT("adminConsole.text.ked1f074a95", { defaultValue: "Exchange Rates" })}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="md:hidden">
          <SeedDefaultsButton compact />
        </div>
      </div>

      {tab === "currencies" && <CurrenciesTab />}
      {tab === "rates" && <ExchangeRatesTab />}
    </div>
  )
}
