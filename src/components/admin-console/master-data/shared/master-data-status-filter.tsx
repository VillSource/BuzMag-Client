import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const STATUS_ITEMS: Record<string, string> = {
  all: "All statuses",
  active: "Active",
  inactive: "Inactive",
}

export function MasterDataStatusFilter({
  value,
  onChange,
  className = "w-36",
}: Readonly<{
  value: string
  onChange: (value: string) => void
  className?: string
}>) {
  return (
    <Select
      value={value}
      items={STATUS_ITEMS}
      onValueChange={(next) => onChange(next ?? "all")}
    >
      <SelectTrigger aria-label="Filter by status" className={className}>
        <SelectValue placeholder="Status" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All statuses</SelectItem>
        <SelectItem value="active">Active</SelectItem>
        <SelectItem value="inactive">Inactive</SelectItem>
      </SelectContent>
    </Select>
  )
}
