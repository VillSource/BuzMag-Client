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
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgUnitLeadershipTab } from "@/components/organization/units/org-unit-leadership-tab"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  formatOrgDate,
  toSafeNumber,
} from "@/lib/organization/org-api-parsers"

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
}: {
  unit: OrganizationUnitDetailResponse
  onEdit: (u: OrganizationUnitDetailResponse) => void
  onMove: (u: OrganizationUnitDetailResponse) => void
  onAssignManager: (u: OrganizationUnitDetailResponse) => void
  onToggleActive: (u: OrganizationUnitDetailResponse) => void
  onDelete: (u: OrganizationUnitDetailResponse) => void
}) {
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
            Edit
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onMove(unit)}>
            <FolderTreeIcon />
            Move
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onAssignManager(unit)}>
            <UserCogIcon />
            Manager
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onToggleActive(unit)}>
            {unit.isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
            {unit.isActive ? "Deactivate" : "Activate"}
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={() => onDelete(unit)}>
            <Trash2Icon />
            Delete
          </Button>
        </div>
        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow label="Code" value={unit.code} />
          <OrgDetailRow label="Name" value={unit.name} />
          <OrgDetailRow label="International name" value={unit.intlName} />
          <OrgDetailRow label="Unit type" value={`${unit.type.name} (${unit.type.code})`} />
          <OrgDetailRow label="Status" value={<OrgStatusBadge active={unit.isActive} />} />
          <OrgDetailRow label="Parent unit" value={parentLabel} />
          <OrgDetailRow label="Manager position" value={managerLabel} />
          <OrgDetailRow label="Depth" value={toSafeNumber(unit.depth)} />
          <OrgDetailRow
            label="Hierarchy path"
            value={<span className="font-mono text-xs">{unit.hierarchyPath}</span>}
          />
          <OrgDetailRow label="Description" value={unit.description || "—"} />
          <OrgDetailRow label="Created" value={formatOrgDate(unit.createdOnUtc)} />
        </div>
      </div>
    </ScrollArea>
  )
}

function OrgUnitChildrenTab({
  unit,
  onNavigateUnit,
}: {
  unit: OrganizationUnitDetailResponse
  onNavigateUnit?: (refId: string) => void
}) {
  if (unit.children.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        This unit currently has no direct child units.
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
              <Button type="button" variant="ghost" size="sm" onClick={() => onNavigateUnit(child.refId)}>
                Open
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function OrgUnitDetailContent(props: OrgUnitDetailContentProps) {
  const { unit, isLoading, isError, onRetry } = props
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }
  if (isError || !unit) {
    return (
      <OrgErrorState
        title="Could not load organization unit"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="children">
            Children
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {unit.children.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="leadership">Leadership Chain</TabsTrigger>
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
