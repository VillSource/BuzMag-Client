import { Textarea } from "@/components/ui/textarea"

// Wrap long names visually while preserving the single-line API value.
export function StudioNameField({
  value,
  placeholder,
  disabled,
  onChange,
}: Readonly<{
  value: string
  placeholder?: string
  disabled?: boolean
  onChange?: (name: string) => void
}>) {
  return (
    <Textarea
      rows={1}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault()
      }}
      onChange={(event) => onChange?.(event.target.value.replaceAll("\n", ""))}
      className="max-h-32 min-h-8 resize-none py-1.5 text-xs wrap-anywhere md:text-xs"
    />
  )
}
