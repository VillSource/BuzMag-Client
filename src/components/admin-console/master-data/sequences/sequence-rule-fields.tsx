import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface SequenceRuleFormState {
  code: string
  name: string
  internationalName: string
  documentTypeCode: string | null
  formatTemplate: string
  resetPolicy: string | null
  overflowPolicy: string | null
  prefix: string
  suffix: string
  scopeCode: string
  startNumber: string
  paddingLength: string
  timeZoneId: string
  isDefault: boolean
}

// oxlint-disable-next-line react/only-export-components
export function getInitialRuleState(editing: NumberSequenceRuleDto | null): SequenceRuleFormState {
  if (!editing) {
    return {
      code: "",
      name: "",
      internationalName: "",
      documentTypeCode: null,
      formatTemplate: "{PREFIX}{YYYY}{MM}-{SEQ}",
      resetPolicy: "YEARLY",
      overflowPolicy: "EXPAND",
      prefix: "",
      suffix: "",
      scopeCode: "",
      startNumber: "1",
      paddingLength: "4",
      timeZoneId: "Asia/Bangkok",
      isDefault: false,
    }
  }
  return {
    code: editing.code,
    name: editing.name,
    internationalName: editing.internationalName,
    documentTypeCode: editing.documentTypeCode,
    formatTemplate: editing.formatTemplate,
    resetPolicy: editing.resetPolicy,
    overflowPolicy: editing.overflowPolicy,
    prefix: editing.prefix ?? "",
    suffix: editing.suffix ?? "",
    scopeCode: editing.scopeCode ?? "",
    startNumber: String(editing.startNumber),
    paddingLength: String(editing.paddingLength),
    timeZoneId: editing.timeZoneId,
    isDefault: editing.isDefaultForDocumentType,
  }
}

// oxlint-disable-next-line react/only-export-components
export function isValidRuleForm(form: SequenceRuleFormState, isEditing: boolean): boolean {
  const hasCore =
    Boolean(form.name.trim()) &&
    Boolean(form.internationalName.trim()) &&
    Boolean(form.formatTemplate.trim()) &&
    Boolean(form.resetPolicy)
  const hasKey = isEditing || (Boolean(form.code.trim()) && Boolean(form.documentTypeCode))
  return hasCore && hasKey
}

function SequenceIdentityFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: SequenceRuleFormState
  isEditing: boolean
  patch: (next: Partial<SequenceRuleFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="seq-code">
          {_adminOrgT("adminConsole.text.kdf6c14a757", { defaultValue: "Rule Code *" })}
        </Label>
        <Input
          id="seq-code"
          value={form.code}
          disabled={isEditing}
          onChange={(e) => patch({ code: e.target.value })}
          placeholder="e.g. INV-DEFAULT"
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.kc63ea0db32", { defaultValue: "Document Type *" })}
        </Label>
        <MasterDataLookupSelect
          lookupKey="documentTypes"
          value={form.documentTypeCode}
          onChange={(v) => patch({ documentTypeCode: v })}
          disabled={isEditing}
          placeholder={_adminOrgT("adminConsole.text.ka288bdb645", {
            defaultValue: "Select document type…",
          })}
          title={_adminOrgT("adminConsole.text.kcff5246887", {
            defaultValue: "Select Document Type",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-name">
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </Label>
        <Input
          id="seq-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k4d9006516e", { defaultValue: "Local name" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-intl">
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </Label>
        <Input
          id="seq-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k6b26e75edd", {
            defaultValue: "English name",
          })}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="seq-tpl">
          {_adminOrgT("adminConsole.text.k879053fecd", { defaultValue: "Format Template *" })}
        </Label>
        <Input
          id="seq-tpl"
          value={form.formatTemplate}
          onChange={(e) => patch({ formatTemplate: e.target.value })}
          placeholder="{PREFIX}{YYYY}{MM}-{SEQ}"
          className="font-mono"
        />
      </div>
    </>
  )
}

function SequencePolicyFields({
  form,
  patch,
}: Readonly<{
  form: SequenceRuleFormState
  patch: (next: Partial<SequenceRuleFormState>) => void
}>) {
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
          placeholder="e.g. INV-"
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

export function SequenceRuleFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: SequenceRuleFormState
  isEditing: boolean
  patch: (next: Partial<SequenceRuleFormState>) => void
}>) {
  return (
    <>
      <SequenceIdentityFields form={form} isEditing={isEditing} patch={patch} />
      <SequencePolicyFields form={form} patch={patch} />
    </>
  )
}
