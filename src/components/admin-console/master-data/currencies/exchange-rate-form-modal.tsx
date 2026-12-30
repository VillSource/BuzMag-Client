import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
import {
  ExchangeRateFields,
  type RateFormState,
} from "@/components/admin-console/master-data/currencies/exchange-rate-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useExchangeRateMutations } from "@/hooks/use-master-data-currencies"

function getInitialRateState(editing: ExchangeRateDto | null): RateFormState {
  if (!editing) {
    return {
      baseCurrency: null,
      targetCurrency: null,
      rateType: "SPOT",
      rate: "",
      unitMultiplier: "1",
      effectiveDate: new Date().toISOString().slice(0, 10),
      expiryDate: "",
      source: "",
    }
  }
  return {
    baseCurrency: editing.baseCurrencyCode,
    targetCurrency: editing.targetCurrencyCode,
    rateType: editing.rateType,
    rate: String(editing.rate),
    unitMultiplier: String(editing.unitMultiplier),
    effectiveDate: editing.effectiveDate,
    expiryDate: editing.expiryDate ?? "",
    source: editing.source ?? "",
  }
}

function isValidRateForm(form: RateFormState, isEditing: boolean): boolean {
  const rateNum = Number(form.rate)
  if (!Number.isFinite(rateNum) || rateNum <= 0) {
    return false
  }
  if (isEditing) {
    return true
  }
  return (
    Boolean(form.baseCurrency) &&
    Boolean(form.targetCurrency) &&
    form.baseCurrency !== form.targetCurrency &&
    Boolean(form.effectiveDate)
  )
}

function ExchangeRateFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: ExchangeRateDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = useExchangeRateMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<RateFormState>(() => getInitialRateState(editing))

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<RateFormState>) => setForm((prev) => ({ ...prev, ...next }))

  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!isValidRateForm(form, isEditing) || isPending) {
      return
    }
    const common = {
      rate: Number(form.rate),
      unitMultiplier: Number(form.unitMultiplier) || 1,
      expiryDate: form.expiryDate || null,
      source: form.source.trim() || null,
    }
    if (editing) {
      update.mutate({ path: { refId: editing.refId }, body: common }, { onSuccess: onClose })
      return
    }
    create.mutate(
      {
        body: {
          baseCurrencyCode: form.baseCurrency ?? "",
          targetCurrencyCode: form.targetCurrency ?? "",
          rateType: form.rateType ?? "SPOT",
          effectiveDate: form.effectiveDate,
          ...common,
          isActive: true,
        },
      },
      { onSuccess: onClose }
    )
  }

  return (
    <form
      id="exchange-rate-form"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <ExchangeRateFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function ExchangeRateFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: ExchangeRateDto | null
  onOpenChange: (open: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [isPending, setIsPending] = React.useState(false)

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={
        editing
          ? _adminOrgT("adminUi.masterData.currencies.exchangeRates.form.editTitle", {
              base: editing.baseCurrencyCode,
              target: editing.targetCurrencyCode,
            })
          : _adminOrgT("adminUi.masterData.currencies.exchangeRates.form.createTitle")
      }
      description={_adminOrgT("adminConsole.text.k115bbf4364", {
        defaultValue: "Configure dated currency conversion rates.",
      })}
      desktopMaxWidthClass="sm:max-w-lg"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="exchange-rate-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminUi.masterData.currencies.exchangeRates.form.createSubmit")}
          </Button>
        </>
      }
    >
      {open && (
        <ExchangeRateFormBody
          key={editing?.refId ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
