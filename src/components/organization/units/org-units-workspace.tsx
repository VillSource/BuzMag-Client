import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { OrgPagination } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { OrgUnitsHierarchyContent } from "@/components/organization/units/org-units-hierarchy-content"
import { OrgUnitsHierarchyOverlays } from "@/components/organization/units/org-units-hierarchy-overlays"
import { OrgUnitsHierarchyToolbar } from "@/components/organization/units/org-units-hierarchy-toolbar"
import {
  useOrgUnitsHierarchyState,
  type OrgUnitsHierarchyState,
} from "@/hooks/use-org-units-hierarchy"
import { collectTreeNodeIds, countTreeNodes } from "@/lib/organization/org-tree-helpers"

function useHierarchyActions(s: OrgUnitsHierarchyState, onCountChange: (count: number) => void) {
  const navigate = useNavigate()

  React.useEffect(() => {
    onCountChange(
      s.viewMode === "tree" ? countTreeNodes(s.filteredTree) : s.tableQuery.paged.totalCount
    )
  }, [onCountChange, s.filteredTree, s.tableQuery.paged.totalCount, s.viewMode])

  const openFullPage = (refId: string) => {
    s.setInspectRefId(null)
    void navigate({ to: "/organization/units/$refId", params: { refId } })
  }
  const toggleExpand = (refId: string) => {
    const next = new Set(s.expandedIds)
    if (next.has(refId)) {
      next.delete(refId)
    } else {
      next.add(refId)
    }
    s.setExpandedOverride(next)
  }
  const openCreateUnit = (parentRefId: string, legalEntityRefId: string) => {
    s.setCreateParent({ parentRefId, legalEntityRefId })
    s.setCreateOpen(true)
  }
  const confirmDelete = async () => {
    if (!s.deleteTarget) {
      return
    }
    try {
      await s.mutations.deleteUnit(s.deleteTarget.refId)
      s.setDeleteTarget(null)
      if (s.inspectRefId === s.deleteTarget.refId) {
        s.setInspectRefId(null)
      }
    } catch {
      // Handled by toast.
    }
  }
  const closeForm = () => {
    s.setCreateOpen(false)
    s.setEditRefId(null)
    s.setCreateParent(null)
  }
  const toggleActive = (item: { refId: string; isActive: boolean }) => {
    if (item.isActive) {
      void s.mutations.deactivateUnit(item.refId)
    } else {
      void s.mutations.activateUnit(item.refId)
    }
  }

  return {
    openFullPage,
    toggleExpand,
    openCreateUnit,
    confirmDelete,
    closeForm,
    toggleActive,
  }
}

function OrgUnitsHierarchyTab({
  onCountChange,
}: Readonly<{
  onCountChange: (count: number) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const s = useOrgUnitsHierarchyState()
  const a = useHierarchyActions(s, onCountChange)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgUnitsHierarchyToolbar
        viewMode={s.viewMode}
        legalEntityValue={s.viewMode === "tree" ? s.treeLeRefId : s.activeLegalEntityRefId}
        legalEntityOptions={s.leOptions.options}
        keyword={s.keyword}
        activeOnly={s.activeOnly}
        isExpanded={s.expandedIds.size > 0}
        onLegalEntityChange={(v) => {
          s.setActiveLegalEntityRefId(v)
          s.setExpandedOverride(null)
          s.setPageNumber(1)
        }}
        onKeywordChange={(v) => {
          s.setKeyword(v)
          s.setPageNumber(1)
        }}
        onViewModeChange={s.setViewMode}
        onToggleExpandAll={() =>
          s.setExpandedOverride(
            s.expandedIds.size > 0 ? new Set() : collectTreeNodeIds(s.treeQuery.nodes)
          )
        }
        onToggleActiveOnly={() => s.setActiveOnly((p) => !p)}
        onOpenCreate={() => a.openCreateUnit("", s.treeLeRefId)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <OrgUnitsHierarchyContent
          s={s}
          openFullPage={a.openFullPage}
          openCreateUnit={a.openCreateUnit}
          toggleExpand={a.toggleExpand}
          toggleActive={a.toggleActive}
        />
      </div>
      {s.viewMode === "table" && (
        <OrgPagination
          pageNumber={s.tableQuery.paged.pageNumber}
          totalPages={s.tableQuery.paged.totalPages}
          totalCount={s.tableQuery.paged.totalCount}
          itemLabel={_adminOrgT("orgUi.units.pagination.itemLabel")}
          hasPrevious={s.tableQuery.paged.hasPrevious}
          hasNext={s.tableQuery.paged.hasNext}
          onPageChange={s.setPageNumber}
        />
      )}
      <OrgUnitsHierarchyOverlays
        inspectRefId={s.inspectRefId}
        editRefId={s.editRefId}
        createOpen={s.createOpen}
        createParent={s.createParent}
        moveTarget={s.moveTarget}
        managerTarget={s.managerTarget}
        deleteTarget={s.deleteTarget}
        treeLegalEntityRefId={s.treeLeRefId}
        treeNodes={s.treeQuery.nodes}
        detail={s.detailQuery.data}
        isLoadingDetail={s.detailQuery.isLoading}
        isDetailError={s.detailQuery.isError}
        mutations={s.mutations}
        onRefetchDetail={() => void s.detailQuery.refetch()}
        onCloseInspect={() => s.setInspectRefId(null)}
        onSelectInspect={s.setInspectRefId}
        onOpenFullPage={a.openFullPage}
        onCloseForm={a.closeForm}
        onSetEditRefId={s.setEditRefId}
        onSetMoveTarget={s.setMoveTarget}
        onSetManagerTarget={s.setManagerTarget}
        onSetDeleteTarget={s.setDeleteTarget}
        onConfirmDelete={() => void a.confirmDelete()}
      />
    </div>
  )
}

export function OrgUnitsWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [unitCount, setUnitCount] = React.useState<number | undefined>(undefined)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.k4783b61761", { defaultValue: "Organization Units" })}
        description={_adminOrgT("organization.text.k3df266c734", {
          defaultValue:
            "Manage structural reporting hierarchies, parent-child units, and leadership assignments.",
        })}
        count={unitCount}
      />
      <OrgUnitsHierarchyTab onCountChange={setUnitCount} />
    </div>
  )
}
