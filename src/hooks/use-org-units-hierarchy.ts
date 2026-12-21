import * as React from "react"
import type { OrgUnitActionTarget } from "@/components/organization/units/org-units-hierarchy-overlays"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useOrgLegalEntityOptions } from "@/hooks/use-org-lookups"
import {
  useOrgTreeQuery,
  useOrgUnitDetailQuery,
  useOrgUnitMutations,
  useOrgUnitsQuery,
} from "@/hooks/use-org-units"
import {
  resolveRequiredLegalEntityRefId,
  useOrganizationContext,
} from "@/lib/organization/org-legal-entity-context"
import {
  collectTreeNodeIds,
  filterOrganizationTree,
} from "@/lib/organization/org-tree-helpers"

export function useOrgUnitsHierarchyState() {
  const { activeLegalEntityRefId, setActiveLegalEntityRefId } =
    useOrganizationContext()
  const leOptions = useOrgLegalEntityOptions()
  const treeLeRefId = React.useMemo(
    () =>
      resolveRequiredLegalEntityRefId(
        activeLegalEntityRefId,
        leOptions.options
      ),
    [activeLegalEntityRefId, leOptions.options]
  )

  const [viewMode, setViewMode] = React.useState<"tree" | "table">("tree")
  const [keyword, setKeyword] = React.useState("")
  const [activeOnly, setActiveOnly] = React.useState(false)
  const [pageNumber, setPageNumber] = React.useState(1)
  const [expandedOverride, setExpandedOverride] =
    React.useState<Set<string> | null>(null)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [editRefId, setEditRefId] = React.useState<string | null>(null)
  const [createParent, setCreateParent] = React.useState<{
    parentRefId: string
    legalEntityRefId: string
  } | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [moveTarget, setMoveTarget] = React.useState<OrgUnitActionTarget | null>(
    null
  )
  const [managerTarget, setManagerTarget] =
    React.useState<OrgUnitActionTarget | null>(null)
  const [deleteTarget, setDeleteTarget] =
    React.useState<OrgUnitActionTarget | null>(null)

  const debouncedKeyword = useDebouncedValue(keyword, 250)
  const treeQuery = useOrgTreeQuery(treeLeRefId, activeOnly)
  const tableQuery = useOrgUnitsQuery({
    pageNumber,
    pageSize: 10,
    keyword: debouncedKeyword,
    legalEntityRefId: activeLegalEntityRefId,
    typeRefId: "all",
    statusFilter: activeOnly ? "active" : "all",
    vacantManagerOnly: false,
  })
  const detailQuery = useOrgUnitDetailQuery(editRefId ?? inspectRefId)
  const mutations = useOrgUnitMutations()
  const filteredTree = React.useMemo(
    () => filterOrganizationTree(treeQuery.nodes, debouncedKeyword),
    [debouncedKeyword, treeQuery.nodes]
  )
  const expandedIds = React.useMemo(
    () => expandedOverride ?? collectTreeNodeIds(treeQuery.nodes),
    [expandedOverride, treeQuery.nodes]
  )

  return {
    activeLegalEntityRefId,
    setActiveLegalEntityRefId,
    leOptions,
    treeLeRefId,
    viewMode,
    setViewMode,
    keyword,
    setKeyword,
    activeOnly,
    setActiveOnly,
    pageNumber,
    setPageNumber,
    expandedIds,
    setExpandedOverride,
    inspectRefId,
    setInspectRefId,
    editRefId,
    setEditRefId,
    createParent,
    setCreateParent,
    createOpen,
    setCreateOpen,
    moveTarget,
    setMoveTarget,
    managerTarget,
    setManagerTarget,
    deleteTarget,
    setDeleteTarget,
    treeQuery,
    tableQuery,
    detailQuery,
    mutations,
    filteredTree,
  }
}

export type OrgUnitsHierarchyState = ReturnType<typeof useOrgUnitsHierarchyState>
