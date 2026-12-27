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
  const personOpts = usePeoplePersonOptions()
  const leOpts = useOrgLegalEntityOptions()
  const workerTypes = usePeopleWorkerTypeOptions()
  const categories = usePeopleEngagementCategoryOptions()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Person *</Label>
          <OrgLookupSelect
            value={form.personRefId}
            onValueChange={(v) => onChange("personRefId", v)}
            options={personOpts.options}
            placeholder="Select person..."
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Legal entity *</Label>
          <OrgLookupSelect
            value={form.legalEntityRefId}
            onValueChange={(v) => {
              onChange("legalEntityRefId", v)
              onChange("seedPositionRefId", "")
              onChange("seedTaxBranchRefId", "")
              onChange("seedCostCenterRefId", "")
            }}
            options={leOpts.options}
            placeholder="Select legal entity..."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-code">Worker code *</Label>
          <Input id="hw-code" placeholder="EMP-0001" value={form.workerCode} onChange={(e) => onChange("workerCode", e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Worker type *</Label>
          <OrgLookupSelect value={form.workerType} onValueChange={(v) => onChange("workerType", v)} options={workerTypes.options} placeholder="Worker type" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Engagement category *</Label>
          <OrgLookupSelect value={form.engagementCategory} onValueChange={(v) => onChange("engagementCategory", v)} options={categories.options} placeholder="Category" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-date">Hire date *</Label>
          <PeopleDatePicker id="hw-date" value={form.hireDate} onChange={(v) => onChange("hireDate", v)} clearable={false} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-exp">Expected end date</Label>
          <PeopleDatePicker id="hw-exp" value={form.expectedEndDate} onChange={(v) => onChange("expectedEndDate", v)} placeholder="Optional end date" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hw-notice">Notice period (days)</Label>
          <Input id="hw-notice" type="number" min={0} placeholder="30" value={form.noticePeriodDays} onChange={(e) => onChange("noticePeriodDays", e.target.value)} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.hasProbation} onCheckedChange={(c) => onChange("hasProbation", Boolean(c))} />
          Probation period
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.isPrimaryRelationship} onCheckedChange={(c) => onChange("isPrimaryRelationship", Boolean(c))} />
          Primary company relationship
        </label>
      </div>

      {form.hasProbation && (
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <Label htmlFor="hw-prob">Probation end date *</Label>
          <PeopleDatePicker id="hw-prob" value={form.probationEndDate} onChange={(v) => onChange("probationEndDate", v)} clearable={false} />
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
  const hasLe = Boolean(form.legalEntityRefId)
  const posOpts = useOrgPositionLookupOptions(form.legalEntityRefId, hasLe)
  const branchOpts = usePeopleTaxBranchOptions(form.legalEntityRefId, hasLe)
  const ccOpts = useOrgCostCenterOptions(form.legalEntityRefId, hasLe)

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border p-3">
      <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Optional Initial Seat &amp; 100% Cost Center
      </span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Initial primary position</Label>
          <OrgLookupSelect
            value={form.seedPositionRefId}
            onValueChange={(v) => onChange("seedPositionRefId", v)}
            options={posOpts.options}
            placeholder="None (assign later)"
            emptyOptionValue=""
            emptyOptionLabel="None (assign later)"
            disabled={!hasLe}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Initial 100% cost center</Label>
          <OrgLookupSelect
            value={form.seedCostCenterRefId}
            onValueChange={(v) => onChange("seedCostCenterRefId", v)}
            options={ccOpts.options}
            placeholder="Fallback to position default"
            emptyOptionValue=""
            emptyOptionLabel="Fallback to position default"
            disabled={!hasLe}
          />
        </div>
      </div>
      {form.seedPositionRefId && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="hw-fte">FTE %</Label>
            <Input id="hw-fte" type="number" min={1} max={100} value={form.seedFtePercentage} onChange={(e) => onChange("seedFtePercentage", e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Work location tax branch</Label>
            <OrgLookupSelect
              value={form.seedTaxBranchRefId}
              onValueChange={(v) => onChange("seedTaxBranchRefId", v)}
              options={branchOpts.options}
              placeholder="Default branch"
              emptyOptionValue=""
              emptyOptionLabel="Default branch"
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
