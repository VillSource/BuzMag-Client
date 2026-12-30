import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { SequenceRuleFormState } from "@/components/admin-console/master-data/sequences/sequence-rule-fields"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface SequencePolicyFieldsProps {
  form: SequenceRuleFormState
  patch: (next: Partial<SequenceRuleFormState>) => void
}

function SequencePolicySelectFields({ form, patch }: Readonly<SequencePolicyFieldsProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.kee2afb69b4", { defaultValue: "Reset Policy *" })}
        </Label>
        <MasterDataEnumSelect
          enumKey="sequenceResetPolicies"
          value={form.resetPolicy}
          onChange={(v) => patch({ resetPolicy: v })}
          placeholder={_adminOrgT("adminConsole.text.k760e218f9a", {
            defaultValue: "Select reset policy…",
          })}
          title={_adminOrgT("adminConsole.text.k3381fdc44e", {
            defaultValue: "Select Reset Policy",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.k5c7990f898", { defaultValue: "Overflow Policy" })}
        </Label>
        <MasterDataEnumSelect
          enumKey="sequenceOverflowPolicies"
          value={form.overflowPolicy}
          onChange={(v) => patch({ overflowPolicy: v })}
          placeholder={_adminOrgT("adminConsole.text.k39e671e731", {
            defaultValue: "Select overflow policy…",
          })}
          title={_adminOrgT("adminConsole.text.k739fbf568d", {
            defaultValue: "Select Overflow Policy",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-prefix">
          {_adminOrgT("adminConsole.text.k90eceb016c", { defaultValue: "Prefix" })}
        </Label>
        <Input
          id="seq-prefix"
          value={form.prefix}
          onChange={(e) => patch({ prefix: e.target.value })}
          placeholder={_adminOrgT("adminUi.masterData.sequences.form.prefixPlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-suffix">
          {_adminOrgT("adminConsole.text.k885db975a3", { defaultValue: "Suffix" })}
        </Label>
        <Input
          id="seq-suffix"
          value={form.suffix}
          onChange={(e) => patch({ suffix: e.target.value })}
        />
      </div>
    </>
  )
}

function SequencePolicyNumericFields({ form, patch }: Readonly<SequencePolicyFieldsProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="seq-start">
          {_adminOrgT("adminConsole.text.k4303f6cf35", { defaultValue: "Start Number" })}
        </Label>
        <Input
          id="seq-start"
          type="number"
          min="1"
          value={form.startNumber}
          onChange={(e) => patch({ startNumber: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-pad">
          {_adminOrgT("adminConsole.text.kc46edd2ae3", { defaultValue: "Padding Length" })}
        </Label>
        <Input
          id="seq-pad"
          type="number"
          min="1"
          max="12"
          value={form.paddingLength}
          onChange={(e) => patch({ paddingLength: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-scope">
          {_adminOrgT("adminConsole.text.kc39d3fe135", { defaultValue: "Scope Code" })}
        </Label>
        <Input
          id="seq-scope"
          value={form.scopeCode}
          onChange={(e) => patch({ scopeCode: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k34c58d95d2", {
            defaultValue: "Optional scope",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-tz">
          {_adminOrgT("adminConsole.text.ka30e720c37", { defaultValue: "Time Zone" })}
        </Label>
        <Input
          id="seq-tz"
          value={form.timeZoneId}
          onChange={(e) => patch({ timeZoneId: e.target.value })}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isDefault}
            onCheckedChange={(v) => patch({ isDefault: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.ka9f5f98a38", {
            defaultValue: "Default rule for this document type",
          })}
        </label>
      </div>
    </>
  )
}

export function SequencePolicyFields({ form, patch }: Readonly<SequencePolicyFieldsProps>) {
  return (
    <>
      <SequencePolicySelectFields form={form} patch={patch} />
      <SequencePolicyNumericFields form={form} patch={patch} />
    </>
  )
}
