import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, XIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { normalizeStringList } from "@/lib/workflows/elsa-ui-value-codec"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

export function StudioMultiChipControl({
  value,
  options,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  options: SelectOptionItem[]
  disabled?: boolean
  onChange: (next: string[]) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [draft, setDraft] = React.useState("")
  const items = normalizeStringList(value)

  const toggleItem = (target: string) => {
    const next = items.includes(target) ? items.filter((i) => i !== target) : [...items, target]
    onChange(next)
  }

  const addDraft = () => {
    const trimmed = draft.trim()
    if (!trimmed || items.includes(trimmed)) return
    onChange([...items, trimmed])
    setDraft("")
  }

  return (
    <div className="flex flex-col gap-2">
      {options.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {options.map((opt) => {
            const active = items.includes(opt.value)
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => toggleItem(opt.value)}
                className={`rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-1">
        {items.map((chip) => (
          <Badge
            key={chip}
            variant="secondary"
            className="h-auto max-w-full gap-1 rounded-lg pr-1 text-xs whitespace-normal"
          >
            <span className="min-w-0 wrap-anywhere">{chip}</span>
            {!disabled && (
              <button
                type="button"
                onClick={() => toggleItem(chip)}
                className="shrink-0 rounded-full p-0.5 hover:bg-muted-foreground/20"
              >
                <XIcon className="size-2.5" />
              </button>
            )}
          </Badge>
        ))}
      </div>

      <div className="flex items-center gap-1.5">
        <Input
          value={draft}
          disabled={disabled}
          placeholder={workflowT("workflows.text.add_item_and_press", {
            defaultValue: "Add item and press +",
          })}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addDraft()
            }
          }}
          className="h-7 text-xs"
        />
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={disabled}
          onClick={addDraft}
        >
          <PlusIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
