import type * as React from "react"
import { cn } from "cn"
import { ChevronDownIcon, XIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

function MultiTags({
  values,
  labelMap,
  placeholder,
  maxVisibleTags,
  onRemove,
}: Readonly<{
  values: string[]
  labelMap: Map<string, string>
  placeholder: string
  maxVisibleTags: number
  onRemove: (val: string) => void
}>) {
  if (values.length === 0) {
    return <span className="truncate text-muted-foreground">{placeholder}</span>
  }
  const visible = values.slice(0, maxVisibleTags)
  const overflow = values.length - visible.length
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-1">
      {visible.map((val) => (
        <Badge key={val} variant="secondary" className="max-w-36 gap-1 pr-1">
          <span className="truncate">{labelMap.get(val) ?? val}</span>
          <span
            role="button"
            tabIndex={0}
            aria-label={`Remove ${labelMap.get(val) ?? val}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onRemove(val)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                e.stopPropagation()
                onRemove(val)
              }
            }}
            className="rounded-xs hover:bg-muted-foreground/20"
          >
            <XIcon className="size-3" />
          </span>
        </Badge>
      ))}
      {overflow > 0 && (
        <Badge variant="outline" className="tabular-nums">
          +{overflow}
        </Badge>
      )}
    </span>
  )
}

export interface OptionSelectTriggerProps
  extends Omit<React.ComponentProps<typeof Button>, "children" | "value"> {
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
  const singlePrefix = singleValue ? renderValuePrefix?.(singleValue) : null
  const singleContent = singleValue ? (
    <span className="flex min-w-0 items-center gap-2">
      {singlePrefix}
      <span className="truncate">{labelMap.get(singleValue) ?? singleValue}</span>
    </span>
  ) : (
    <span className="truncate text-muted-foreground">{placeholder}</span>
  )

  return (
    <Button
      type="button"
      variant="outline"
      role="combobox"
      aria-expanded={open}
      aria-label={ariaLabel}
      disabled={disabled}
      {...buttonProps}
      className={cn(
        "h-auto min-h-9 w-full justify-between gap-2 px-3 py-1.5 font-normal",
        className
      )}
    >
      <span className="flex min-w-0 flex-1 items-center text-left">
        {multiple ? (
          <MultiTags
            values={multiValues}
            labelMap={labelMap}
            placeholder={placeholder}
            maxVisibleTags={maxVisibleTags}
            onRemove={onRemoveTag}
          />
        ) : (
          singleContent
        )}
      </span>
      <span className="flex shrink-0 items-center gap-1">
        {clearable && hasValue && !disabled && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear selection"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClear}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onClear(e as unknown as React.MouseEvent)
              }
            }}
            className="rounded-xs p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <XIcon className="size-3.5" />
          </span>
        )}
        <ChevronDownIcon className="size-4 text-muted-foreground" />
      </span>
    </Button>
  )
}
