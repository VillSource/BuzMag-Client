import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Select value={value} items={STATUS_ITEMS} onValueChange={(next) => onChange(next ?? "all")}>
      <SelectTrigger
        aria-label={_adminOrgT("adminConsole.text.kf43653d7fa", {
          defaultValue: "Filter by status",
        })}
        className={className}
      >
        <SelectValue
          placeholder={_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
        />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">
          {_adminOrgT("adminConsole.text.k6405179d24", { defaultValue: "All statuses" })}
        </SelectItem>
        <SelectItem value="active">
          {_adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })}
        </SelectItem>
        <SelectItem value="inactive">
          {_adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
        </SelectItem>
      </SelectContent>
    </Select>
  )
}
