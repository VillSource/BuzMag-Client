import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { OrganizationUnitDetailResponse } from "@/api/generated/types/OrganizationUnitDetailResponse"
import {
  OrgDetailSkeleton,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgUnitLeadershipTab } from "@/components/organization/units/org-unit-leadership-tab"
import { OrgUnitOverviewTab } from "@/components/organization/units/org-unit-overview-tab"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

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
