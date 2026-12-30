import type * as React from "react"
import { useTranslation } from "react-i18next"
import { cn } from "cn"
import { ChevronDownIcon, XIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"

function MultiTags({
  values,
  labelMap,
  placeholder,
  maxVisibleTags,
  disabled,
  onRemove,
}: Readonly<{
  values: string[]
  labelMap: Map<string, string>
  placeholder: string
  maxVisibleTags: number
  disabled: boolean
  onRemove: (val: string) => void
}>) {
  const { t } = useTranslation()
  if (values.length === 0) {
    return <span className="truncate text-muted-foreground">{placeholder}</span>
  }
  const visible = values.slice(0, maxVisibleTags)
  const overflow = values.length - visible.length
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-1">
      {visible.map((val) => {
        const label = labelMap.get(val) ?? val
        return (
          <Badge key={val} variant="secondary" className="max-w-36 gap-1 pr-1">
            <span className="truncate">{label}</span>
            {!disabled && (
              <button
                type="button"
                aria-label={t("sharedUi.optionSelect.removeItem", { label })}
                onClick={(e) => {
                  e.stopPropagation()
                  onRemove(val)
                }}
                className="pointer-events-auto rounded-xs hover:bg-muted-foreground/20 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <XIcon className="size-3" />
              </button>
            )}
          </Badge>
        )
      })}
      {overflow > 0 && (
        <Badge variant="outline" className="tabular-nums">
          +{overflow}
        </Badge>
      )}
    </span>
  )
}

export interface OptionSelectTriggerProps extends Omit<
  React.ComponentProps<"button">,
  "children" | "value"
> {
  open: boolean
  clearable: boolean
  hasValue: boolean
  multiple: boolean
  singleValue: string | null | undefined
  multiValues: string[]
  maxVisibleTags: number
  labelMap: Map<string, string>
  placeholder: string
  ariaLabel: string
  renderValuePrefix?: (value: string) => React.ReactNode
  onClear: (e: React.MouseEvent) => void
  onRemoveTag: (val: string) => void
}

function SingleValueContent({
  value,
  labelMap,
  placeholder,
  renderValuePrefix,
}: Readonly<{
  value: string | null | undefined
  labelMap: Map<string, string>
  placeholder: string
  renderValuePrefix?: (value: string) => React.ReactNode
}>) {
  if (!value) {
    return <span className="truncate text-muted-foreground">{placeholder}</span>
  }
  return (
    <span className="flex min-w-0 items-center gap-2">
      {renderValuePrefix?.(value)}
      <span className="truncate">{labelMap.get(value) ?? value}</span>
    </span>
  )
}

export function OptionSelectTrigger({
  open,
  disabled = false,
  clearable,
  hasValue,
  multiple,
  singleValue,
  multiValues,
  maxVisibleTags,
  labelMap,
  placeholder,
  ariaLabel,
  className,
  renderValuePrefix,
  onClear,
  onRemoveTag,
  ...buttonProps
}: Readonly<OptionSelectTriggerProps>) {
  const { t } = useTranslation()
  const showClear = clearable && hasValue && !disabled

  return (
    <div
      className={cn(
        "relative inline-flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-normal transition-all select-none hover:bg-muted hover:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        open && "bg-muted text-foreground",
        disabled && "pointer-events-none opacity-50",
        className
      )}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        {...buttonProps}
        className="absolute inset-0 rounded-lg outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <span className="pointer-events-none relative z-10 flex min-w-0 flex-1 items-center text-left">
        {multiple ? (
          <MultiTags
            values={multiValues}
            labelMap={labelMap}
            placeholder={placeholder}
            maxVisibleTags={maxVisibleTags}
            disabled={disabled}
            onRemove={onRemoveTag}
          />
        ) : (
          <SingleValueContent
            value={singleValue}
            labelMap={labelMap}
            placeholder={placeholder}
            renderValuePrefix={renderValuePrefix}
          />
        )}
      </span>
      <span className="pointer-events-none relative z-10 flex shrink-0 items-center gap-1">
        {showClear && (
          <button
            type="button"
            aria-label={t("sharedUi.optionSelect.clearSelection")}
            onClick={onClear}
            className="pointer-events-auto rounded-xs p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <XIcon className="size-3.5" />
          </button>
        )}
        <ChevronDownIcon className="size-4 text-muted-foreground" />
      </span>
    </div>
  )
}
