import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

// oxlint-disable-next-line react/only-export-components
export function resolveStorageLabel(
  driverType: string | null | undefined,
  options: SelectOptionItem[]
): string {
  if (!driverType) return "Default"
  const matched = options.find((opt) => opt.value === driverType)
  if (matched) return matched.label
  const short = driverType.split(".").pop() ?? driverType
  return short.replace(/StorageDriver$/, "") || short
}

export function StorageDriverSelect({
  value,
  options,
  triggerClassName,
  placeholder,
  showSelectedDescription = false,
  onChange,
}: Readonly<{
  value: string
  options: SelectOptionItem[]
  triggerClassName?: string
  placeholder?: string
  showSelectedDescription?: boolean
  onChange: (value: string) => void
}>) {
  const { t } = useTranslation()
  const selectedOption = options.find((opt) => opt.value === value)

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <Select value={value} onValueChange={(v) => onChange(v ?? "")}>
        <SelectTrigger className={triggerClassName ?? "h-8 w-full text-xs"}>
          <SelectValue
            placeholder={placeholder ?? t("workflowsUi.studio.variables.storageDriverPlaceholder")}
          >
            {value ? resolveStorageLabel(value, options) : null}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="studio-inspector-options">
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="py-1.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium">{opt.label}</span>
                {opt.description && (
                  <span className="text-[10px] leading-snug text-muted-foreground whitespace-normal">
                    {opt.description}
                  </span>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {showSelectedDescription && selectedOption?.description && (
        <p className="text-[10px] leading-snug text-muted-foreground">
          {selectedOption.description}
        </p>
      )}
    </div>
  )
}
