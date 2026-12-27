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
  if (!leRefId && !isLoading) {
    return (
      <OrgEmptyState
        icon={<FolderTreeIcon />}
        title="Create a legal entity first"
        description="Organization trees are scoped per legal entity."
      />
    )
  }
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load organization tree"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (nodes.length === 0) {
    return (
      <OrgEmptyState
        icon={<GitBranchIcon />}
        title="No organization units found"
        description="Add a root unit to start building this legal entity's hierarchy."
        action={
          <Button size="sm" onClick={onCreateRoot}>
            <PlusIcon />
            Add root unit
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
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load organization units"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<GitBranchIcon />}
        title="No organization units found"
        description="Try adjusting your search or create a new unit."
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
