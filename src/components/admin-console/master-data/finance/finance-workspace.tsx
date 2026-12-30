import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PaymentMethodsTab } from "@/components/admin-console/master-data/finance/payment-methods-tab"
import { PaymentTermsTab } from "@/components/admin-console/master-data/finance/payment-terms-tab"
import { TaxCodesTab } from "@/components/admin-console/master-data/finance/tax-codes-tab"
import { SeedDefaultsButton } from "@/components/admin-console/master-data/shared/seed-defaults-button"
import { AdminPageHeader } from "@/components/admin-console/shared/admin-page-header"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type FinanceTabKey = "tax-codes" | "payment-terms" | "payment-methods"

export function FinanceWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [tab, setTab] = React.useState<FinanceTabKey>("tax-codes")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AdminPageHeader
        title={_adminOrgT("adminConsole.text.kdeba46b807", { defaultValue: "Tax & Payments" })}
        description={_adminOrgT("adminConsole.text.k44395a73a8", {
          defaultValue: "Manage tax codes, payment terms, and settlement payment methods.",
        })}
        action={<SeedDefaultsButton />}
      />

      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 md:px-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as FinanceTabKey)}>
          <TabsList>
            <TabsTrigger value="tax-codes">
              {_adminOrgT("adminConsole.text.k6c8ae5e5f5", { defaultValue: "Tax Codes" })}
            </TabsTrigger>
            <TabsTrigger value="payment-terms">
              {_adminOrgT("adminConsole.text.kabb6fb9c0b", { defaultValue: "Payment Terms" })}
            </TabsTrigger>
            <TabsTrigger value="payment-methods">
              {_adminOrgT("adminConsole.text.kad68e79c90", { defaultValue: "Payment Methods" })}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="md:hidden">
          <SeedDefaultsButton compact />
        </div>
      </div>

      {tab === "tax-codes" && <TaxCodesTab />}
      {tab === "payment-terms" && <PaymentTermsTab />}
      {tab === "payment-methods" && <PaymentMethodsTab />}
    </div>
  )
}
