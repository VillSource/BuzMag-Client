import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { FolderTreeIcon, GitBranchIcon, PlusIcon } from "lucide-react"
import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"
import type { OrganizationUnitSummaryResponse } from "@/api/generated/types/OrganizationUnitSummaryResponse"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
} from "@/components/organization/shared/org-list-primitives"
import { OrgUnitsTable } from "@/components/organization/units/org-units-table"
import { OrgUnitsTreeView } from "@/components/organization/units/org-units-tree-view"
import { Button } from "@/components/ui/button"

export function OrgUnitsTreePane({
  leRefId,
  isLoading,
  isError,
  nodes,
  expandedIds,
  onRetry,
  onToggleExpand,
  onInspect,
  onOpenFullPage,
  onAddChild,
  onEdit,
  onMove,
  onAssignManager,
  onToggleActive,
  onDelete,
  onCreateRoot,
}: Readonly<{
  leRefId: string
  isLoading: boolean
  isError: boolean
  nodes: OrganizationTreeNodeResponse[]
  expandedIds: Set<string>
  onRetry: () => void
  onToggleExpand: (refId: string) => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onAddChild: (n: OrganizationTreeNodeResponse) => void
  onEdit: (refId: string) => void
  onMove: (n: OrganizationTreeNodeResponse) => void
  onAssignManager: (n: OrganizationTreeNodeResponse) => void
  onToggleActive: (n: OrganizationTreeNodeResponse) => void
  onDelete: (n: OrganizationTreeNodeResponse) => void
  onCreateRoot: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (!leRefId && !isLoading) {
    return (
      <OrgEmptyState
        icon={<FolderTreeIcon />}
        title={_adminOrgT("organization.text.kc483a55558", {
          defaultValue: "Create a legal entity first",
        })}
        description={_adminOrgT("organization.text.kb4d94282d5", {
          defaultValue: "Organization trees are scoped per legal entity.",
        })}
      />
    )
  }
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.k75386055c2", {
          defaultValue: "Could not load organization tree",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (nodes.length === 0) {
    return (
      <OrgEmptyState
        icon={<GitBranchIcon />}
        title={_adminOrgT("organization.text.k4d19ba2fec", {
          defaultValue: "No organization units found",
        })}
        description={_adminOrgT("organization.text.ka30d214a59", {
          defaultValue: "Add a root unit to start building this legal entity's hierarchy.",
        })}
        action={
          <Button size="sm" onClick={onCreateRoot}>
            <PlusIcon />
            {_adminOrgT("organization.text.k6baa1b8eca", { defaultValue: "Add root unit" })}
          </Button>
        }
      />
    )
  }
  return (
    <OrgUnitsTreeView
      nodes={nodes}
      expandedIds={expandedIds}
      onToggleExpand={onToggleExpand}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onAddChild={onAddChild}
      onEdit={onEdit}
      onMove={onMove}
      onAssignManager={onAssignManager}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}

export function OrgUnitsTablePane({
  isLoading,
  isError,
  items,
  onRetry,
  onInspect,
  onOpenFullPage,
  onAddChild,
  onEdit,
  onMove,
  onAssignManager,
  onToggleActive,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: OrganizationUnitSummaryResponse[]
  onRetry: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onAddChild: (u: OrganizationUnitSummaryResponse) => void
  onEdit: (refId: string) => void
  onMove: (u: OrganizationUnitSummaryResponse) => void
  onAssignManager: (u: OrganizationUnitSummaryResponse) => void
  onToggleActive: (u: OrganizationUnitSummaryResponse) => void
  onDelete: (u: OrganizationUnitSummaryResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.k4e143ecfca", {
          defaultValue: "Could not load organization units",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<GitBranchIcon />}
        title={_adminOrgT("organization.text.k4d19ba2fec", {
          defaultValue: "No organization units found",
        })}
        description={_adminOrgT("organization.text.ke8589e318b", {
          defaultValue: "Try adjusting your search or create a new unit.",
        })}
      />
    )
  }
  return (
    <OrgUnitsTable
      units={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onAddChild={onAddChild}
      onEdit={onEdit}
      onMove={onMove}
      onAssignManager={onAssignManager}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}
