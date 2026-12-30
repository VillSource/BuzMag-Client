import * as React from "react"
import { useTranslation } from "react-i18next"
import { cn } from "cn"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface LabeledSelectOption {
  value: string
  label: string
  colorHex?: string | null
  disabled?: boolean
}

export interface LabeledSelectProps {
  value: string | null | undefined
  onValueChange: (value: string | null) => void
  options: readonly LabeledSelectOption[]
  placeholder?: string
  emptyOptionLabel?: string
  disabled?: boolean
  className?: string
  triggerClassName?: string
  ariaLabel?: string
  formatFallbackLabel?: (raw: string) => string
}

const EMPTY_SENTINEL = "__empty__"

function defaultFallback(raw: string): string {
  return raw
    .toLowerCase()
    .split("_")
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ""))
    .join(" ")
}

export function LabeledSelect({
  value,
  onValueChange,
  options,
  placeholder,
  emptyOptionLabel,
  disabled,
  className,
  triggerClassName,
  ariaLabel,
  formatFallbackLabel = defaultFallback,
}: Readonly<LabeledSelectProps>) {
  const { t } = useTranslation()
  const { itemsMap, resolvedOptions } = React.useMemo(() => {
    const map: Record<string, string> = {}
    const list: LabeledSelectOption[] = [...options]
    if (emptyOptionLabel) {
      map[EMPTY_SENTINEL] = emptyOptionLabel
    }
    for (const opt of options) {
      map[opt.value] = opt.label
    }
    if (value && !map[value]) {
      const fallback = formatFallbackLabel(value)
      map[value] = fallback
      list.unshift({ value, label: fallback })
    }
    return { itemsMap: map, resolvedOptions: list }
  }, [emptyOptionLabel, formatFallbackLabel, options, value])

  const selectValue = value || (emptyOptionLabel ? EMPTY_SENTINEL : null)

  return (
    <Select
      value={selectValue}
      items={itemsMap}
      disabled={disabled}
      onValueChange={(next) => {
        if (!next || next === EMPTY_SENTINEL) {
          onValueChange(null)
          return
        }
        onValueChange(next)
      }}
    >
      <SelectTrigger aria-label={ariaLabel} className={cn("w-full", className, triggerClassName)}>
        <SelectValue placeholder={placeholder ?? t("sharedUi.select.placeholder")} />
      </SelectTrigger>
      <SelectContent>
        {emptyOptionLabel && <SelectItem value={EMPTY_SENTINEL}>{emptyOptionLabel}</SelectItem>}
        {resolvedOptions.length === 0 && !emptyOptionLabel && (
          <div className="px-2 py-2 text-center text-xs text-muted-foreground">
            {t("sharedUi.select.empty")}
          </div>
        )}
        {resolvedOptions.map((opt) => (
          <SelectItem key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.colorHex ? (
              <span className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: opt.colorHex }}
                />
                <span className="truncate">{opt.label}</span>
              </span>
            ) : (
              opt.label
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
