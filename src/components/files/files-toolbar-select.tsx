import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function ToolbarSelect<T extends string>({
  value,
  ariaLabel,
  options,
  onChange,
}: Readonly<{
  value: T
  ariaLabel: string
  options: readonly { value: T; label: string }[]
  onChange: (next: T) => void
}>) {
  const currentLabel = options.find((opt) => opt.value === value)?.label ?? value

  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (next) {
          onChange(next as T)
        }
      }}
    >
      <SelectTrigger size="sm" aria-label={ariaLabel}>
        <SelectValue>{currentLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
