import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { CheckCircle2Icon, PencilIcon, Trash2Icon, XCircleIcon } from "lucide-react"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { MasterDataFlag } from "@/components/shared/master-data-flag"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"

export interface HolidayCalendarListPaneProps {
  items: HolidayCalendarSummaryDto[]
  selectedId: string | null
  isLoading: boolean
  onSelect: (calendar: HolidayCalendarSummaryDto) => void
  onEdit: (calendar: HolidayCalendarSummaryDto) => void
  onToggleActive: (calendar: HolidayCalendarSummaryDto) => void
  onDelete: (calendar: HolidayCalendarSummaryDto) => void
}

const SKELETON_KEYS = ["sk-1", "sk-2", "sk-3", "sk-4", "sk-5", "sk-6"]

function HolidayCalendarListItem({
  cal,
  isSelected,
  onSelect,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  cal: HolidayCalendarSummaryDto
  isSelected: boolean
  onSelect: (calendar: HolidayCalendarSummaryDto) => void
  onEdit: (calendar: HolidayCalendarSummaryDto) => void
  onToggleActive: (calendar: HolidayCalendarSummaryDto) => void
  onDelete: (calendar: HolidayCalendarSummaryDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div
      className={cn(
        "group flex items-start justify-between gap-2 rounded-lg border px-3 py-2.5 transition-colors",
        isSelected
          ? "border-primary/40 bg-primary/5"
          : "border-transparent hover:border-border hover:bg-muted/50"
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(cal)}
        className="flex min-w-0 flex-1 flex-col gap-1 text-left"
      >
        <div className="flex items-center gap-1.5">
          <MasterDataFlag kind="country" code={cal.countryCode} />
          <span className="font-mono text-xs font-medium text-muted-foreground">{cal.code}</span>
          {cal.isSystemTemplate && (
            <Badge variant="outline" className="h-4 px-1 text-[10px]">
              {_adminOrgT("adminConsole.text.k3ec1ae061c", { defaultValue: "Template" })}
            </Badge>
          )}
        </div>
        <div className="truncate text-sm font-medium">{cal.name}</div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">{cal.internationalName}</span>
          <Badge
            variant={cal.isActive ? "secondary" : "outline"}
            className="ml-auto h-4 shrink-0 px-1.5 text-[10px]"
          >
            {cal.isActive
              ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
              : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
          </Badge>
        </div>
      </button>
      <OrgRowActions
        title={cal.name}
        subtitle={cal.code}
        items={[
          {
            id: "edit",
            label: "Edit calendar",
            icon: <PencilIcon />,
            onSelect: () => onEdit(cal),
          },
          {
            id: "toggle",
            label: cal.isActive ? "Deactivate" : "Activate",
            icon: cal.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
            onSelect: () => onToggleActive(cal),
          },
          {
            id: "delete",
            label: "Delete",
            icon: <Trash2Icon />,
            variant: "destructive",
            separatorBefore: true,
            onSelect: () => onDelete(cal),
          },
        ]}
      />
    </div>
  )
}

export function HolidayCalendarListPane({
  items,
  selectedId,
  isLoading,
  onSelect,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<HolidayCalendarListPaneProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 p-3">
        {SKELETON_KEYS.map((k) => (
          <Skeleton key={k} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k92583d39ce", {
          defaultValue: "No holiday calendars match your filters.",
        })}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5 p-2.5">
      {items.map((cal) => (
        <HolidayCalendarListItem
          key={cal.refId}
          cal={cal}
          isSelected={cal.refId === selectedId}
          onSelect={onSelect}
          onEdit={onEdit}
          onToggleActive={onToggleActive}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
