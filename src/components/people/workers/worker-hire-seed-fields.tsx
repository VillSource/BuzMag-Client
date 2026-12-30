import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import type { HireWorkerFormState } from "@/components/people/workers/worker-hire-fields"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useOrgCostCenterOptions, useOrgPositionLookupOptions } from "@/hooks/use-org-lookups"
import { usePeopleTaxBranchOptions } from "@/hooks/use-people-lookups"

type HireUpdater = <K extends keyof HireWorkerFormState>(
  key: K,
  val: HireWorkerFormState[K]
) => void

export function HireSeedFields({
  form,
  onChange,
}: Readonly<{
  form: HireWorkerFormState
  onChange: HireUpdater
}>) {
  const { t: tPeople } = useTranslation()

  const hasLe = Boolean(form.legalEntityRefId)
  const posOpts = useOrgPositionLookupOptions(form.legalEntityRefId, hasLe)
  const branchOpts = usePeopleTaxBranchOptions(form.legalEntityRefId, hasLe)
  const ccOpts = useOrgCostCenterOptions(form.legalEntityRefId, hasLe)

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border p-3">
      <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {tPeople("peopleUi.workers.hire.optionalSeatCostSection")}
      </span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_8063f7cca4")}</Label>
          <OrgLookupSelect
            value={form.seedPositionRefId}
            onValueChange={(v) => onChange("seedPositionRefId", v)}
            options={posOpts.options}
            placeholder={tPeople("people.text_b1acaa0b57")}
            emptyOptionValue=""
            emptyOptionLabel={tPeople("people.text_b1acaa0b57")}
            disabled={!hasLe}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_b5fbcec7f1")}</Label>
          <OrgLookupSelect
            value={form.seedCostCenterRefId}
            onValueChange={(v) => onChange("seedCostCenterRefId", v)}
            options={ccOpts.options}
            placeholder={tPeople("people.text_6611b00a6c")}
            emptyOptionValue=""
            emptyOptionLabel={tPeople("people.text_6611b00a6c")}
            disabled={!hasLe}
          />
        </div>
      </div>
      {form.seedPositionRefId && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="hw-fte">{tPeople("people.text_3c575193c0")}</Label>
            <Input
              id="hw-fte"
              type="number"
              min={1}
              max={100}
              value={form.seedFtePercentage}
              onChange={(e) => onChange("seedFtePercentage", e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_c37c56a037")}</Label>
            <OrgLookupSelect
              value={form.seedTaxBranchRefId}
              onValueChange={(v) => onChange("seedTaxBranchRefId", v)}
              options={branchOpts.options}
              placeholder={tPeople("people.text_80f8aa6ac7")}
              emptyOptionValue=""
              emptyOptionLabel={tPeople("people.text_80f8aa6ac7")}
            />
          </div>
        </div>
      )}
    </div>
  )
}
