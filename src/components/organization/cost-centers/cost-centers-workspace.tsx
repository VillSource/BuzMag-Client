import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import {
  CostCentersBody,
  CostCentersOverlays,
  CostCentersToolbar,
} from "@/components/organization/cost-centers/cost-centers-workspace-parts"
import { OrgPagination } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  useOrgCostCenterDetailQuery,
  useOrgCostCenterMutations,
  useOrgCostCentersQuery,
  type CostCenterFilters,
} from "@/hooks/use-org-cost-centers"
import { useOrgCostCenterFunctionTypes, useOrgLegalEntityOptions } from "@/hooks/use-org-lookups"
import {
  resolveRequiredLegalEntityRefId,
  useOrganizationContext,
} from "@/lib/organization/org-legal-entity-context"

const INITIAL_CC_FILTERS: Omit<CostCenterFilters, "legalEntityRefId"> = {
  pageNumber: 1,
  pageSize: 10,
  keyword: "",
  functionType: "all",
  statusFilter: "all",
  postingFilter: "all",
}

function useCostCenterWorkspaceState() {
  const navigate = useNavigate()
  const { activeLegalEntityRefId, setActiveLegalEntityRefId } = useOrganizationContext()
  const leOptions = useOrgLegalEntityOptions()
  const fnTypes = useOrgCostCenterFunctionTypes()
  const [filters, setFilters] = React.useState(INITIAL_CC_FILTERS)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [editRefId, setEditRefId] = React.useState<string | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<{
    refId: string
    label: string
  } | null>(null)

  const listQuery = useOrgCostCentersQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
    legalEntityRefId: activeLegalEntityRefId,
  })
  const detailQuery = useOrgCostCenterDetailQuery(editRefId ?? inspectRefId)
  const mutations = useOrgCostCenterMutations()
  const defaultLeRefId = React.useMemo(
    () => resolveRequiredLegalEntityRefId(activeLegalEntityRefId, leOptions.options),
    [activeLegalEntityRefId, leOptions.options]
  )

  const patchFilters = (next: Partial<typeof filters>) =>
    setFilters((p) => ({ ...p, ...next, pageNumber: next.pageNumber ?? 1 }))

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/organization/cost-centers/$refId", params: { refId } })
  }
  const confirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    try {
      await mutations.deleteCostCenter(deleteTarget.refId)
      setDeleteTarget(null)
      if (inspectRefId === deleteTarget.refId) {
        setInspectRefId(null)
      }
    } catch {
      // Handled by toast.
    }
  }
  const hasFilters = [
    filters.keyword.trim().length > 0,
    filters.functionType !== "all",
    filters.statusFilter !== "all",
    filters.postingFilter !== "all",
  ].some(Boolean)

  return {
    activeLegalEntityRefId,
    setActiveLegalEntityRefId,
    leOptions,
    fnTypes,
    filters,
    setFilters,
    patchFilters,
    hasFilters,
    inspectRefId,
    setInspectRefId,
    editRefId,
    setEditRefId,
    createOpen,
    setCreateOpen,
    deleteTarget,
    setDeleteTarget,
    listQuery,
    detailQuery,
    mutations,
    defaultLeRefId,
    openFullPage,
    confirmDelete,
  }
}

export function CostCentersWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  const s = useCostCenterWorkspaceState()

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.kbc9f66a9a7", { defaultValue: "Cost Centers" })}
        description={_adminOrgT("organization.text.k991e1f73ae", {
          defaultValue:
            "Manage accounting cost center hierarchies, IAS 1 functions, and posting locks.",
        })}
        count={s.listQuery.paged.totalCount}
        action={
          <Button size="sm" onClick={() => s.setCreateOpen(true)}>
            <PlusIcon />
            {_adminOrgT("organization.text.kc4aeed290d", { defaultValue: "Add cost center" })}
          </Button>
        }
      />
      <CostCentersToolbar
        isMobile={isMobile}
        legalEntityRefId={s.activeLegalEntityRefId}
        legalEntityOptions={s.leOptions.options}
        keyword={s.filters.keyword}
        functionType={s.filters.functionType}
        fnTypes={s.fnTypes.items}
        postingFilter={s.filters.postingFilter}
        statusFilter={s.filters.statusFilter}
        hasFilters={s.hasFilters}
        onLegalEntityChange={(v) => {
          s.setActiveLegalEntityRefId(v)
          s.patchFilters({ pageNumber: 1 })
        }}
        onKeywordChange={(keyword) => s.patchFilters({ keyword })}
        onFunctionTypeChange={(functionType) => s.patchFilters({ functionType })}
        onPostingChange={(postingFilter) => s.patchFilters({ postingFilter })}
        onStatusChange={(statusFilter) => s.patchFilters({ statusFilter })}
        onClear={() => s.setFilters(INITIAL_CC_FILTERS)}
        onOpenCreate={() => s.setCreateOpen(true)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <CostCentersBody
          isLoading={s.listQuery.isLoading}
          isError={s.listQuery.isError}
          items={s.listQuery.paged.items}
          onRetry={() => void s.listQuery.refetch()}
          onCreate={() => s.setCreateOpen(true)}
          onInspect={s.setInspectRefId}
          onOpenFullPage={s.openFullPage}
          onEdit={s.setEditRefId}
          onToggleActive={(item) => {
            if (item.isActive) {
              void s.mutations.deactivateCostCenter(item.refId)
            } else {
              void s.mutations.activateCostCenter(item.refId)
            }
          }}
          onTogglePosting={(item) => {
            if (item.isPostingBlocked) {
              void s.mutations.unblockPosting(item.refId)
            } else {
              void s.mutations.blockPosting(item.refId)
            }
          }}
          onDelete={(item) =>
            s.setDeleteTarget({ refId: item.refId, label: `${item.code} — ${item.name}` })
          }
        />
      </div>
      <OrgPagination
        pageNumber={s.listQuery.paged.pageNumber}
        totalPages={s.listQuery.paged.totalPages}
        totalCount={s.listQuery.paged.totalCount}
        itemLabel="cost centers"
        hasPrevious={s.listQuery.paged.hasPrevious}
        hasNext={s.listQuery.paged.hasNext}
        onPageChange={(pageNumber) => s.setFilters((p) => ({ ...p, pageNumber }))}
      />
      <CostCentersOverlays
        inspectRefId={s.inspectRefId}
        editRefId={s.editRefId}
        createOpen={s.createOpen}
        deleteTarget={s.deleteTarget}
        defaultLeRefId={s.defaultLeRefId}
        detail={s.detailQuery.data}
        isLoadingDetail={s.detailQuery.isLoading}
        isDetailError={s.detailQuery.isError}
        mutations={s.mutations}
        onRefetchDetail={() => void s.detailQuery.refetch()}
        onCloseInspect={() => s.setInspectRefId(null)}
        onSelectInspect={s.setInspectRefId}
        onOpenFullPage={s.openFullPage}
        onEdit={s.setEditRefId}
        onCloseForm={() => {
          s.setCreateOpen(false)
          s.setEditRefId(null)
        }}
        onSetDeleteTarget={s.setDeleteTarget}
        onConfirmDelete={() => void s.confirmDelete()}
      />
    </div>
  )
}
