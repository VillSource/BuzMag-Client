import { Label } from "@/components/ui/label"

export function StudioFieldMeta({
  name,
  typeName,
}: Readonly<{ name?: string | null; typeName: string }>) {
  return (
    <div className="flex min-w-0 flex-auto flex-wrap items-baseline gap-x-1.5 gap-y-1 wrap-anywhere">
      <Label className="block min-w-0 text-xs leading-snug font-semibold select-text">{name}</Label>
      <span className="max-w-full rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] leading-snug text-muted-foreground">
        {typeName}
      </span>
    </div>
  )
}
