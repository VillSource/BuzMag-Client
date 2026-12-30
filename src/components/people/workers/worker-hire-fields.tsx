import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  useOrgCostCenterOptions,
  useOrgLegalEntityOptions,
  useOrgPositionLookupOptions,
} from "@/hooks/use-org-lookups"
import {
  usePeopleEngagementCategoryOptions,
  usePeoplePersonOptions,
  usePeopleTaxBranchOptions,
  usePeopleWorkerTypeOptions,
} from "@/hooks/use-people-lookups"

export interface HireWorkerFormState {
  personRefId: string
  legalEntityRefId: string
  workerCode: string
  workerType: string
  engagementCategory: string
  hireDate: string
  hasProbation: boolean
  probationEndDate: string
  expectedEndDate: string
  noticePeriodDays: string
  isPrimaryRelationship: boolean
  seedPositionRefId: string
  seedFtePercentage: string
  seedTaxBranchRefId: string
  seedCostCenterRefId: string
  reason: string
}

type HireUpdater = <K extends keyof HireWorkerFormState>(
  key: K,
  val: HireWorkerFormState[K]
) => void

function HireCoreFields({
  form,
  onChange,
}: Readonly<{
  form: HireWorkerFormState
  onChange: HireUpdater
}>) {
  const { t: tPeople } = useTranslation()

  const personOpts = usePeoplePersonOptions()
  const leOpts = useOrgLegalEntityOptions()
  const workerTypes = usePeopleWorkerTypeOptions()
  const categories = usePeopleEngagementCategoryOptions()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_88c1775f1a")}</Label>
          <OrgLookupSelect
            value={form.personRefId}
            onValueChange={(v) => onChange("personRefId", v)}
            options={personOpts.options}
            placeholder={tPeople("people.text_f9d6ced977")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_b5e057ee0c")}</Label>
          <OrgLookupSelect
            value={form.legalEntityRefId}
            onValueChange={(v) => {
              onChange("legalEntityRefId", v)
              onChange("seedPositionRefId", "")
              onChange("seedTaxBranchRefId", "")
              onChange("seedCostCenterRefId", "")
            }}
            options={leOpts.options}
            placeholder={tPeople("people.text_b96700feb8")}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-code">{tPeople("people.text_274f5392ff")}</Label>
          <Input
            id="hw-code"
            placeholder={tPeople("peopleUi.workers.hire.workerCodePlaceholder")}
            value={form.workerCode}
            onChange={(e) => onChange("workerCode", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_2a1d2aa9b9")}</Label>
          <OrgLookupSelect
            value={form.workerType}
            onValueChange={(v) => onChange("workerType", v)}
            options={workerTypes.options}
            placeholder={tPeople("people.text_a61bff7d3f")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_816a23c505")}</Label>
          <OrgLookupSelect
            value={form.engagementCategory}
            onValueChange={(v) => onChange("engagementCategory", v)}
            options={categories.options}
            placeholder={tPeople("people.text_a3c686e711")}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-date">{tPeople("people.text_189867819e")}</Label>
          <PeopleDatePicker
            id="hw-date"
            value={form.hireDate}
            onChange={(v) => onChange("hireDate", v)}
            clearable={false}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-exp">{tPeople("people.text_1033ced98b")}</Label>
          <PeopleDatePicker
            id="hw-exp"
            value={form.expectedEndDate}
            onChange={(v) => onChange("expectedEndDate", v)}
            placeholder={tPeople("people.text_ea72403842")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-notice">{tPeople("people.text_3afd92420c")}</Label>
          <Input
            id="hw-notice"
            type="number"
            min={0}
            placeholder="30"
            value={form.noticePeriodDays}
            onChange={(e) => onChange("noticePeriodDays", e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.hasProbation}
            onCheckedChange={(c) => onChange("hasProbation", Boolean(c))}
          />
          {tPeople("people.text_d4527c04ce")}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isPrimaryRelationship}
            onCheckedChange={(c) => onChange("isPrimaryRelationship", Boolean(c))}
          />
          {tPeople("people.text_84226a9b24")}
        </label>
      </div>

      {form.hasProbation && (
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <Label htmlFor="hw-prob">{tPeople("people.text_77e2601d4f")}</Label>
          <PeopleDatePicker
            id="hw-prob"
            value={form.probationEndDate}
            onChange={(v) => onChange("probationEndDate", v)}
            clearable={false}
          />
        </div>
      )}
    </>
  )
}

function HireSeedFields({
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

export function WorkerHireFields({
  form,
  onChange,
}: Readonly<{
  form: HireWorkerFormState
  onChange: HireUpdater
}>) {
  return (
    <div className="flex flex-col gap-3.5">
      <HireCoreFields form={form} onChange={onChange} />
      <HireSeedFields form={form} onChange={onChange} />
    </div>
  )
}
