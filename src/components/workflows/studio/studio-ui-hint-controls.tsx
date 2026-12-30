import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { normalizeDropdownValue, normalizeStringList } from "@/lib/workflows/elsa-ui-value-codec"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

export { CodeInputControl } from "@/components/workflows/studio/studio-code-input-control"

export function PasswordInputControl({
  value,
  placeholder,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  placeholder?: string
  disabled?: boolean
  onChange: (nextValue: string) => void
}>) {
  const { t } = useTranslation()
  const [visible, setVisible] = React.useState(false)
  const textVal =
    typeof value === "string" || typeof value === "number" || typeof value === "boolean"
      ? String(value)
      : ""

  return (
    <div className="flex items-center gap-1">
      <Input
        type={visible ? "text" : "password"}
        value={textVal}
        placeholder={placeholder ?? t("workflows.text.sensitive_placeholder")}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 flex-1 text-xs"
      />
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        className="shrink-0"
        title={t(visible ? "workflows.text.hide_value" : "workflows.text.show_value")}
        onClick={() => setVisible((prev) => !prev)}
      >
        {visible ? <EyeOffIcon className="size-3.5" /> : <EyeIcon className="size-3.5" />}
      </Button>
    </div>
  )
}

export function RadioListInputControl({
  value,
  options,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  options: SelectOptionItem[]
  disabled?: boolean
  onChange: (nextValue: string) => void
}>) {
  const groupId = React.useId()
  const selected = normalizeDropdownValue(value, options) ?? ""

  return (
    <RadioGroup
      value={selected}
      disabled={disabled}
      onValueChange={(next) => onChange(String(next ?? ""))}
      className="gap-1.5 rounded-lg border bg-card p-2.5"
    >
      {options.map((opt) => {
        const itemId = `${groupId}-${opt.value}`
        return (
          <div key={opt.value} className="flex items-center gap-2">
            <RadioGroupItem id={itemId} value={opt.value} />
            <Label htmlFor={itemId} className="cursor-pointer text-xs font-normal text-foreground">
              {opt.label}
            </Label>
          </div>
        )
      })}
    </RadioGroup>
  )
}

export function CheckListInputControl({
  value,
  options,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  options: SelectOptionItem[]
  disabled?: boolean
  onChange: (nextValue: string[]) => void
}>) {
  const groupId = React.useId()
  const selected = normalizeStringList(value)

  const toggle = (target: string, checked: boolean) => {
    const next = checked
      ? [...new Set([...selected, target])]
      : selected.filter((item) => item !== target)
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border bg-card p-2.5">
      {options.map((opt) => {
        const itemId = `${groupId}-${opt.value}`
        const isChecked = selected.includes(opt.value)
        return (
          <div key={opt.value} className="flex items-center gap-2">
            <Checkbox
              id={itemId}
              checked={isChecked}
              disabled={disabled}
              onCheckedChange={(checked) => toggle(opt.value, Boolean(checked))}
            />
            <Label htmlFor={itemId} className="cursor-pointer text-xs font-normal text-foreground">
              {opt.label}
            </Label>
          </div>
        )
      })}
    </div>
  )
}
