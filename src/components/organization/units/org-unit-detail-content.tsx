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
import {
  OrgDetailRow,
  OrgDetailSkeleton,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgUnitLeadershipTab } from "@/components/organization/units/org-unit-leadership-tab"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatOrgDate, toSafeNumber } from "@/lib/organization/org-api-parsers"

export interface OrgUnitDetailContentProps {
  unit: OrganizationUnitDetailResponse | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onEdit: (unit: OrganizationUnitDetailResponse) => void
  onMove: (unit: OrganizationUnitDetailResponse) => void
  onAssignManager: (unit: OrganizationUnitDetailResponse) => void
  onToggleActive: (unit: OrganizationUnitDetailResponse) => void
  onDelete: (unit: OrganizationUnitDetailResponse) => void
  onNavigateUnit?: (refId: string) => void
}

function OrgUnitOverviewTab({
  unit,
  onEdit,
  onMove,
  onAssignManager,
  onToggleActive,
  onDelete,
}: Readonly<{
  unit: OrganizationUnitDetailResponse
  onEdit: (u: OrganizationUnitDetailResponse) => void
  onMove: (u: OrganizationUnitDetailResponse) => void
  onAssignManager: (u: OrganizationUnitDetailResponse) => void
  onToggleActive: (u: OrganizationUnitDetailResponse) => void
  onDelete: (u: OrganizationUnitDetailResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const parentLabel = unit.parentName
    ? `${unit.parentName} (${unit.parentCode ?? ""})`
    : "Root unit"
  const managerLabel = unit.managerTitle
    ? `${unit.managerTitle} (${unit.managerCode ?? ""})`
    : "Vacant"

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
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

function OrgUnitChildrenTab({
  unit,
  onNavigateUnit,
}: Readonly<{
  unit: OrganizationUnitDetailResponse
  onNavigateUnit?: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (unit.children.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("organization.text.kf2f6606274", {
          defaultValue: "This unit currently has no direct child units.",
        })}
      </p>
    )
  }
  return (
    <div className="flex flex-col divide-y px-4">
      {unit.children.map((child) => (
        <div key={child.refId} className="flex items-center justify-between gap-2 py-3">
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs text-muted-foreground">{child.code}</span>
              <span className="truncate text-sm font-medium">{child.name}</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {child.typeName} · {child.intlName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <OrgStatusBadge active={child.isActive} />
            {onNavigateUnit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onNavigateUnit(child.refId)}
              >
                {_adminOrgT("organization.text.kcf9b77061f", { defaultValue: "Open" })}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function OrgUnitDetailContent(props: Readonly<OrgUnitDetailContentProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { unit, isLoading, isError, onRetry } = props
  if (isLoading) {
    return <OrgDetailSkeleton tabs={3} rows={8} />
  }
  if (isError || !unit) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kbd18ec0cc0", {
          defaultValue: "Could not load organization unit",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">
            {_adminOrgT("organization.text.k0efc2e6be4", { defaultValue: "Overview" })}
          </TabsTrigger>
          <TabsTrigger value="children">
            {_adminOrgT("organization.text.kdcf75191c5", { defaultValue: "Children" })}
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {unit.children.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="leadership">
            {_adminOrgT("organization.text.kd7784bb7db", { defaultValue: "Leadership Chain" })}
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <OrgUnitOverviewTab
          unit={unit}
          onEdit={props.onEdit}
          onMove={props.onMove}
          onAssignManager={props.onAssignManager}
          onToggleActive={props.onToggleActive}
          onDelete={props.onDelete}
        />
      </TabsContent>
      <TabsContent value="children" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <OrgUnitChildrenTab unit={unit} onNavigateUnit={props.onNavigateUnit} />
        </ScrollArea>
      </TabsContent>
      <TabsContent value="leadership" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <OrgUnitLeadershipTab refId={unit.refId} />
        </ScrollArea>
      </TabsContent>
    </Tabs>
  )
}
