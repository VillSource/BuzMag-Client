import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, SaveIcon, Trash2Icon } from "lucide-react"
import type { LeaveEntitlementRuleInput } from "@/api/generated/types/LeaveEntitlementRuleInput"
import type { LeavePolicyDto } from "@/api/generated/types/LeavePolicyDto"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

export interface LeaveEntitlementRulesEditorProps {
  policy: LeavePolicyDto
  isSaving: boolean
  onSave: (rules: LeaveEntitlementRuleInput[]) => Promise<unknown>
}

interface EditableRule {
  key: string
  minTenureMonths: string
  maxTenureMonths: string
  entitlementUnits: string
}

function toEditable(policy: LeavePolicyDto): EditableRule[] {
  return policy.entitlementRules.map((r, idx) => ({
    key: `rule-${r.minTenureMonths}-${r.maxTenureMonths ?? "inf"}-${idx}`,
    minTenureMonths: String(r.minTenureMonths),
    maxTenureMonths:
      r.maxTenureMonths !== null && r.maxTenureMonths !== undefined
        ? String(r.maxTenureMonths)
        : "",
    entitlementUnits: String(r.entitlementUnits),
  }))
}

function RuleRow({
  rule,
  onChange,
  onRemove,
}: Readonly<{
  rule: EditableRule
  onChange: (patch: Partial<EditableRule>) => void
  onRemove: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2">
      <Input
        type="number"
        min={0}
        value={rule.minTenureMonths}
        onChange={(e) => onChange({ minTenureMonths: e.target.value })}
      />
      <Input
        type="number"
        min={0}
        placeholder={tPeople("people.text_b8bef37b71")}
        value={rule.maxTenureMonths}
        onChange={(e) => onChange({ maxTenureMonths: e.target.value })}
      />
      <Input
        type="number"
        min={0}
        step="0.5"
        value={rule.entitlementUnits}
        onChange={(e) => onChange({ entitlementUnits: e.target.value })}
      />
      <Button type="button" size="icon-sm" variant="ghost" onClick={onRemove}>
        <Trash2Icon className="size-3.5 text-destructive" />
      </Button>
    </div>
  )
}

export function LeaveEntitlementRulesEditor({
  policy,
  isSaving,
  onSave,
}: Readonly<LeaveEntitlementRulesEditorProps>) {
  const { t: tPeople } = useTranslation()

  const [rules, setRules] = React.useState<EditableRule[]>(() => toEditable(policy))

  const addRow = () => {
    setRules((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}`,
        minTenureMonths: prev.length === 0 ? "0" : "12",
        maxTenureMonths: "",
        entitlementUnits: "6",
      },
    ])
  }

  const updateRow = (key: string, patch: Partial<EditableRule>) => {
    setRules((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  const handleSave = () => {
    void onSave(
      rules.map((r) => ({
        minTenureMonths: Number(r.minTenureMonths) || 0,
        maxTenureMonths: r.maxTenureMonths ? Number(r.maxTenureMonths) : null,
        entitlementUnits: Number(r.entitlementUnits) || 0,
      }))
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{tPeople("people.text_62407bb18f")}</h3>
          <p className="text-xs text-muted-foreground">{tPeople("people.text_12a069c6e4")}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={addRow}>
            <PlusIcon />
            {tPeople("people.text_6d5c28d823")}
          </Button>
          <Button type="button" size="sm" disabled={isSaving} onClick={handleSave}>
            {isSaving ? <Spinner className="size-3.5" /> : <SaveIcon />}
            {tPeople("people.text_bf2aac0874")}
          </Button>
        </div>
      </div>
      {rules.length === 0 ? (
        <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
          {tPeople("people.text_7a97ef4b6b")}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 px-1 text-[11px] font-medium text-muted-foreground">
            <span>{tPeople("people.text_8c5bc9b50c")}</span>
            <span>{tPeople("people.text_75f2007c8b")}</span>
            <span>{tPeople("people.text_1a1baa7792")}</span>
            <span className="w-8" />
          </div>
          {rules.map((rule) => (
            <RuleRow
              key={rule.key}
              rule={rule}
              onChange={(p) => updateRow(rule.key, p)}
              onRemove={() => setRules((prev) => prev.filter((r) => r.key !== rule.key))}
            />
          ))}
        </div>
      )}
    </div>
  )
}
