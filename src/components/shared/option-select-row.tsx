import * as React from "react"
import { cn } from "cn"
import { CheckIcon } from "lucide-react"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"

export function OptionCheckIndicator({
  selected,
  multiple,
}: Readonly<{ selected: boolean; multiple: boolean }>) {
  return (
    <span
      className={cn(
        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border",
        multiple ? "border-input" : "border-transparent",
        selected && multiple && "border-primary bg-primary text-primary-foreground",
        selected && !multiple && "text-primary"
      )}
    >
      {selected && <CheckIcon className="size-3.5" />}
    </span>
  )
}

export function OptionRow({
  item,
  selected,
  multiple,
  prefix,
  onSelect,
}: Readonly<{
  item: UnifiedOptionItemDto
  selected: boolean
  multiple: boolean
  prefix?: React.ReactNode
  onSelect: (item: UnifiedOptionItemDto) => void
}>) {
  return (
    <button
      type="button"
      disabled={item.disable}
      onClick={() => onSelect(item)}
      className={cn(
        "flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
        "hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:outline-none",
        selected && "bg-accent/60 font-medium",
        item.disable && "pointer-events-none opacity-50"
      )}
    >
      <OptionCheckIndicator selected={selected} multiple={multiple} />
      {prefix && <span className="mt-0.5 flex shrink-0 items-center">{prefix}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{item.label}</span>
        {item.description && (
          <span className="truncate text-xs text-muted-foreground">{item.description}</span>
        )}
      </span>
    </button>
  )
}
