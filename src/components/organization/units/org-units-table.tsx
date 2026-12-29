import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  CheckCircle2Icon,
  EyeIcon,
  FolderTreeIcon,
  Maximize2Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UserCogIcon,
  XCircleIcon,
} from "lucide-react"
import type { OrganizationUnitSummaryResponse } from "@/api/generated/types/OrganizationUnitSummaryResponse"
import { OrgStatusBadge } from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"

export interface OrgUnitsTableProps {
  units: OrganizationUnitSummaryResponse[]
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onAddChild: (unit: OrganizationUnitSummaryResponse) => void
  onEdit: (refId: string) => void
  onMove: (unit: OrganizationUnitSummaryResponse) => void
  onAssignManager: (unit: OrganizationUnitSummaryResponse) => void
  onToggleActive: (unit: OrganizationUnitSummaryResponse) => void
  onDelete: (unit: OrganizationUnitSummaryResponse) => void
}

function buildUnitActions(unit: OrganizationUnitSummaryResponse, props: OrgUnitsTableProps) {
  return [
    {
      id: "inspect",
      label: "Quick inspect",
      icon: <EyeIcon />,
      onSelect: () => props.onInspect(unit.refId),
    },
    {
      id: "detail",
      label: "Open full detail",
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(unit.refId),
    },
    {
      id: "add-child",
      label: "Add child unit",
      icon: <PlusIcon />,
      separatorBefore: true,
      onSelect: () => props.onAddChild(unit),
    },
    {
      id: "edit",
      label: "Edit unit",
      icon: <PencilIcon />,
      onSelect: () => props.onEdit(unit.refId),
    },
    {
      id: "move",
      label: "Move unit",
      icon: <FolderTreeIcon />,
      onSelect: () => props.onMove(unit),
    },
    {
      id: "manager",
      label: "Assign manager",
      icon: <UserCogIcon />,
      onSelect: () => props.onAssignManager(unit),
    },
    {
      id: "toggle",
      label: unit.isActive ? "Deactivate" : "Activate",
      icon: unit.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
      onSelect: () => props.onToggleActive(unit),
    },
    {
      id: "delete",
      label: "Delete unit",
      icon: <Trash2Icon />,
      variant: "destructive" as const,
      separatorBefore: true,
      onSelect: () => props.onDelete(unit),
    },
  ]
}

function OrgUnitsMobileList(props: Readonly<OrgUnitsTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col divide-y">
      {props.units.map((unit) => (
        <div key={unit.refId} className="flex items-start justify-between gap-3 px-3.5 py-3">
          <button
            type="button"
            onClick={() => props.onInspect(unit.refId)}
            className="flex min-w-0 flex-1 flex-col gap-1 text-left"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px]">
                {unit.code}
              </Badge>
              <Badge variant="secondary" className="text-[11px]">
                {unit.typeName}
              </Badge>
              <OrgStatusBadge active={unit.isActive} />
            </div>
            <span className="truncate text-sm font-medium">{unit.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {unit.parentName ? `Parent: ${unit.parentName}` : "Root unit"}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {unit.managerTitle
                ? `Manager: ${unit.managerTitle}`
                : _adminOrgT("organization.text.k9ec495107e", { defaultValue: "Vacant manager" })}
            </span>
          </button>
          <OrgRowActions
            title={unit.name}
            subtitle={unit.code}
            items={buildUnitActions(unit, props)}
          />
        </div>
      ))}
    </div>
  )
}

export function OrgUnitsTable(props: Readonly<OrgUnitsTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  if (isMobile) {
    return <OrgUnitsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("organization.text.kf6b935ab33", { defaultValue: "Unit" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k3deb745651", { defaultValue: "Type" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k23d692f07a", { defaultValue: "Parent" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k18eaa92200", { defaultValue: "Manager Position" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
          <TableHead className="w-14 pr-6 text-right">
            {_adminOrgT("organization.text.kc3cd636a58", { defaultValue: "Actions" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.units.map((unit) => (
          <TableRow
            key={unit.refId}
            onClick={() => props.onInspect(unit.refId)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{unit.code}</span>
                  <span className="font-medium">{unit.name}</span>
                </div>
                <span className="text-xs text-muted-foreground">{unit.intlName}</span>
              </div>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{unit.typeName}</Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">{unit.parentName ?? "Root"}</TableCell>
            <TableCell>
              {unit.managerTitle ? (
                <span>{unit.managerTitle}</span>
              ) : (
                <span className="text-xs text-amber-600 dark:text-amber-400">
                  {_adminOrgT("organization.text.k1966f9678d", { defaultValue: "Vacant" })}
                </span>
              )}
            </TableCell>
            <TableCell>
              <OrgStatusBadge active={unit.isActive} />
            </TableCell>
            <TableCell className="pr-6 text-right">
              <OrgRowActions
                title={unit.name}
                subtitle={unit.code}
                items={buildUnitActions(unit, props)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
