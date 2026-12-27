import {
  OrgUnitsTablePane,
  OrgUnitsTreePane,
} from "@/components/organization/units/org-units-hierarchy-panes"
import type { OrgUnitsHierarchyState } from "@/hooks/use-org-units-hierarchy"

export function OrgUnitsHierarchyContent({
  s,
  openFullPage,
  openCreateUnit,
  toggleExpand,
  toggleActive,
}: Readonly<{
  s: OrgUnitsHierarchyState
  openFullPage: (refId: string) => void
  openCreateUnit: (parentRefId: string, legalEntityRefId: string) => void
  toggleExpand: (refId: string) => void
  toggleActive: (item: { refId: string; isActive: boolean }) => void
}>) {
  if (s.viewMode === "tree") {
    return (
      <OrgUnitsTreePane
        leRefId={s.treeLeRefId}
        isLoading={s.treeQuery.isLoading || s.leOptions.isLoading}
        isError={s.treeQuery.isError}
        nodes={s.filteredTree}
        expandedIds={s.expandedIds}
        onRetry={() => void s.treeQuery.refetch()}
        onToggleExpand={toggleExpand}
        onInspect={s.setInspectRefId}
        onOpenFullPage={openFullPage}
        onAddChild={(n) => openCreateUnit(n.refId, s.treeLeRefId)}
        onEdit={s.setEditRefId}
        onMove={(n) =>
          s.setMoveTarget({
            refId: n.refId,
            label: `${n.code} — ${n.name}`,
            legalEntityRefId: s.treeLeRefId,
          })
        }
        onAssignManager={(n) =>
          s.setManagerTarget({
            refId: n.refId,
            label: `${n.code} — ${n.name}`,
            managerRefId: n.managerRefId,
            legalEntityRefId: s.treeLeRefId,
          })
        }
        onToggleActive={toggleActive}
        onDelete={(n) =>
          s.setDeleteTarget({ refId: n.refId, label: `${n.code} — ${n.name}` })
        }
        onCreateRoot={() => openCreateUnit("", s.treeLeRefId)}
      />
    )
  }

  return (
    <OrgUnitsTablePane
      isLoading={s.tableQuery.isLoading}
      isError={s.tableQuery.isError}
      items={s.tableQuery.paged.items}
      onRetry={() => void s.tableQuery.refetch()}
      onInspect={s.setInspectRefId}
      onOpenFullPage={openFullPage}
      onAddChild={(u) =>
        openCreateUnit(u.refId, u.legalEntityRefId ?? s.treeLeRefId)
      }
      onEdit={s.setEditRefId}
      onMove={(u) =>
        s.setMoveTarget({
          refId: u.refId,
          label: `${u.code} — ${u.name}`,
          parentRefId: u.parentRefId,
          legalEntityRefId: u.legalEntityRefId ?? s.treeLeRefId,
        })
      }
      onAssignManager={(u) =>
        s.setManagerTarget({
          refId: u.refId,
          label: `${u.code} — ${u.name}`,
          managerRefId: u.managerRefId,
          legalEntityRefId: u.legalEntityRefId ?? s.treeLeRefId,
        })
      }
      onToggleActive={toggleActive}
      onDelete={(u) =>
        s.setDeleteTarget({ refId: u.refId, label: `${u.code} — ${u.name}` })
      }
    />
  )
}
