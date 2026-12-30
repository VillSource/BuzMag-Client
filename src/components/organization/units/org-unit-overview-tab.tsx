import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  CheckCircle2Icon,
  FolderTreeIcon,
  PencilIcon,
  Trash2Icon,
  UserCogIcon,
  XCircleIcon,
} from "lucide-react"
import type { OrganizationUnitDetailResponse } from "@/api/generated/types/OrganizationUnitDetailResponse"
import { OrgDetailRow, OrgStatusBadge } from "@/components/organization/shared/org-list-primitives"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatOrgDate, toSafeNumber } from "@/lib/organization/org-api-parsers"

export interface OrgUnitOverviewTabProps {
  unit: OrganizationUnitDetailResponse
  onEdit: (u: OrganizationUnitDetailResponse) => void
  onMove: (u: OrganizationUnitDetailResponse) => void
  onAssignManager: (u: OrganizationUnitDetailResponse) => void
  onToggleActive: (u: OrganizationUnitDetailResponse) => void
  onDelete: (u: OrganizationUnitDetailResponse) => void
}

function OrgUnitOverviewActions({
  unit,
  onEdit,
  onMove,
  onAssignManager,
  onToggleActive,
  onDelete,
}: Readonly<OrgUnitOverviewTabProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => onEdit(unit)}>
        <PencilIcon />
        {_adminOrgT("organization.text.k5301648dcf", { defaultValue: "Edit" })}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => onMove(unit)}>
        <FolderTreeIcon />
        {_adminOrgT("organization.text.k76cdb95072", { defaultValue: "Move" })}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => onAssignManager(unit)}>
        <UserCogIcon />
        {_adminOrgT("organization.text.kbabe3050e2", { defaultValue: "Manager" })}
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => onToggleActive(unit)}>
        {unit.isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
        {unit.isActive
          ? _adminOrgT("organization.text.kd65ded9428", { defaultValue: "Deactivate" })
          : _adminOrgT("organization.text.k92ef08325a", { defaultValue: "Activate" })}
      </Button>
      <Button type="button" variant="destructive" size="sm" onClick={() => onDelete(unit)}>
        <Trash2Icon />
        {_adminOrgT("organization.text.kf6fdbe48dc", { defaultValue: "Delete" })}
      </Button>
    </div>
  )
}

export function OrgUnitOverviewTab(props: Readonly<OrgUnitOverviewTabProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { unit } = props
  const parentLabel = unit.parentName
    ? `${unit.parentName} (${unit.parentCode ?? ""})`
    : _adminOrgT("orgUi.units.common.rootUnit")
  const managerLabel = unit.managerTitle
    ? `${unit.managerTitle} (${unit.managerCode ?? ""})`
    : _adminOrgT("orgUi.units.common.vacant")

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <OrgUnitOverviewActions {...props} />
        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow
            label={_adminOrgT("organization.text.kadac69379a", { defaultValue: "Code" })}
            value={unit.code}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k709a23220f", { defaultValue: "Name" })}
            value={unit.name}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kb35e18a069", {
              defaultValue: "International name",
            })}
            value={unit.intlName}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k9feef04e13", { defaultValue: "Unit type" })}
            value={`${unit.type.name} (${unit.type.code})`}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kbae7d5be70", { defaultValue: "Status" })}
            value={<OrgStatusBadge active={unit.isActive} />}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kf4f4b582a2", { defaultValue: "Parent unit" })}
            value={parentLabel}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kc82db935de", {
              defaultValue: "Manager position",
            })}
            value={managerLabel}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kdf0e298e35", { defaultValue: "Depth" })}
            value={toSafeNumber(unit.depth)}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k6dd4b27d39", { defaultValue: "Hierarchy path" })}
            value={<span className="font-mono text-xs">{unit.hierarchyPath}</span>}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.k55f8ebc805", { defaultValue: "Description" })}
            value={unit.description || "—"}
          />
          <OrgDetailRow
            label={_adminOrgT("organization.text.kaccf40c89b", { defaultValue: "Created" })}
            value={formatOrgDate(unit.createdOnUtc)}
          />
        </div>
      </div>
    </ScrollArea>
  )
}
