import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { CalendarIcon, CheckCircle2Icon, PencilIcon, Trash2Icon, XCircleIcon } from "lucide-react"
import type { TaxBranchResponse } from "@/api/generated/types/TaxBranchResponse"
import { OrgStatusBadge } from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import { formatAddressSummary, formatOrgDate } from "@/lib/organization/org-api-parsers"

function getBranchHolidayCalendarRefId(branch: TaxBranchResponse | null): string | null {
  if (!branch) return null
  const rec = branch as unknown as Record<string, unknown>
  const val = rec.holidayCalendarRefId ?? rec.holidayCalendarId
  return typeof val === "string" && val.length > 0 ? val : null
}

export function TaxBranchRow({
  branch,
  onEdit,
  onSetCalendar,
  onToggle,
  onRemove,
}: Readonly<{
  branch: TaxBranchResponse
  onEdit: (branch: TaxBranchResponse) => void
  onSetCalendar: (branch: TaxBranchResponse) => void
  onToggle: (branch: TaxBranchResponse) => void
  onRemove: (branch: TaxBranchResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const branchCalendarRefId = getBranchHolidayCalendarRefId(branch)
  return (
    <div className="flex items-start justify-between gap-3 p-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-muted-foreground">{branch.branchCode}</span>
          <span className="truncate text-sm font-medium">{branch.name}</span>
          {branch.isHeadOffice && (
            <Badge variant="outline">
              {_adminOrgT("organization.text.k7556e1a9f6", { defaultValue: "Head Office" })}
            </Badge>
          )}
          <OrgStatusBadge active={branch.isActive} />
          {branchCalendarRefId && (
            <Badge variant="secondary" className="text-[10px]">
              {_adminOrgT("organization.text.k01b24d48c2", { defaultValue: "Custom holidays" })}
            </Badge>
          )}
        </div>
        <span className="truncate text-xs text-muted-foreground">{branch.intlName}</span>
        <span className="text-xs text-muted-foreground">
          {formatAddressSummary(branch.address)}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {_adminOrgT("orgUi.legalEntities.taxBranches.detail.registeredDate", {
            date: formatOrgDate(branch.registeredDate),
          })}
          {branch.closedDate
            ? ` · ${_adminOrgT("orgUi.legalEntities.taxBranches.detail.closedDate", {
                date: formatOrgDate(branch.closedDate),
              })}`
            : ""}
        </span>
      </div>
      <OrgRowActions
        title={branch.name}
        subtitle={_adminOrgT("orgUi.legalEntities.taxBranches.detail.branchCodeSubtitle", {
          code: branch.branchCode,
        })}
        items={[
          {
            id: "edit",
            label: _adminOrgT("orgUi.legalEntities.taxBranches.actions.edit"),
            icon: <PencilIcon />,
            onSelect: () => onEdit(branch),
          },
          {
            id: "holiday-calendar",
            label: _adminOrgT("orgUi.legalEntities.taxBranches.actions.setHolidayCalendar"),
            icon: <CalendarIcon />,
            onSelect: () => onSetCalendar(branch),
          },
          {
            id: "toggle",
            label: branch.isActive
              ? _adminOrgT("orgUi.legalEntities.taxBranches.actions.close")
              : _adminOrgT("orgUi.legalEntities.taxBranches.actions.reactivate"),
            icon: branch.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
            onSelect: () => onToggle(branch),
          },
          {
            id: "remove",
            label: _adminOrgT("orgUi.legalEntities.taxBranches.actions.remove"),
            icon: <Trash2Icon />,
            variant: "destructive",
            separatorBefore: true,
            onSelect: () => onRemove(branch),
          },
        ]}
      />
    </div>
  )
}
