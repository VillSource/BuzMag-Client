import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { buildOptionItemsMap } from "@/lib/organization/org-api-parsers"

export interface OrgLookupSelectProps {
  value: string
  onValueChange: (value: string) => void
  options: UnifiedOptionItemDto[]
  placeholder: string
  emptyOptionValue?: string
  emptyOptionLabel?: string
  disabled?: boolean
  className?: string
  ariaLabel?: string
}

export function OrgLookupSelect({
  value,
  onValueChange,
  options,
  placeholder,
  emptyOptionValue,
  emptyOptionLabel,
  disabled,
  className,
  ariaLabel,
}: Readonly<OrgLookupSelectProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const items = React.useMemo(() => {
    const extra =
      emptyOptionValue !== undefined && emptyOptionLabel
        ? { [emptyOptionValue]: emptyOptionLabel }
        : undefined
    return buildOptionItemsMap(options, extra)
  }, [emptyOptionLabel, emptyOptionValue, options])

  const hasEmptyOption = emptyOptionValue !== undefined && Boolean(emptyOptionLabel)
  const selectValue = value === "" && !hasEmptyOption ? null : value

  return (
    <Select
      value={selectValue}
      items={items}
      disabled={disabled}
      onValueChange={(next) => onValueChange(next ?? emptyOptionValue ?? "")}
    >
      <SelectTrigger aria-label={ariaLabel} className={cn("w-full", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {hasEmptyOption && <SelectItem value={emptyOptionValue}>{emptyOptionLabel}</SelectItem>}
        {options.length === 0 && !hasEmptyOption && (
          <div className="px-2 py-2 text-center text-xs text-muted-foreground">
            {_adminOrgT("organization.text.k7a19b6deae", { defaultValue: "No options available" })}
          </div>
        )}
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value} disabled={opt.disable}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
