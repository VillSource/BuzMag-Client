import * as React from "react"
import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  PositionsBody,
  PositionsToolbar,
} from "@/components/organization/positions/positions-workspace-parts"
import { OrgPagination } from "@/components/organization/shared/org-list-primitives"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useOrgJobGradeOptions,
  useOrgJobOptions,
  useOrgLegalEntityOptions,
  useOrgUnitOptions,
} from "@/hooks/use-org-lookups"
import {
  useOrgPositionsQuery,
  type PositionFilters,
  type useOrgPositionMutations,
} from "@/hooks/use-org-positions"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"

const INITIAL_FILTERS: Omit<PositionFilters, "legalEntityRefId"> = {
  pageNumber: 1,
  pageSize: 10,
  keyword: "",
  orgUnitRefId: "all",
  jobRefId: "all",
  jobGradeRefId: "all",
  statusFilter: "all",
  leadershipFilter: "all",
}

export function PositionsDirectoryTab({
  onCountChange,
  onInspect,
  onOpenFullPage,
  onEdit,
  onOpenCreate,
  onDelete,
  mutations,
}: Readonly<{
  onCountChange: (count: number) => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onOpenCreate: () => void
  onDelete: (t: { refId: string; label: string }) => void
  mutations: ReturnType<typeof useOrgPositionMutations>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { activeLegalEntityRefId, setActiveLegalEntityRefId } = useOrganizationContext()
  const [filters, setFilters] = React.useState(INITIAL_FILTERS)
  const leOptions = useOrgLegalEntityOptions()
  const unitOptions = useOrgUnitOptions(activeLegalEntityRefId)
  const jobOptions = useOrgJobOptions()
  const gradeOptions = useOrgJobGradeOptions()

  const listQuery = useOrgPositionsQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
    legalEntityRefId: activeLegalEntityRefId,
  })

  React.useEffect(() => {
    onCountChange(listQuery.paged.totalCount)
  }, [listQuery.paged.totalCount, onCountChange])

  const patch = (next: Partial<typeof filters>) =>
    setFilters((p) => ({ ...p, ...next, pageNumber: next.pageNumber ?? 1 }))

  const hasFilters = [
    filters.keyword.trim(),
    filters.orgUnitRefId !== "all",
    filters.jobRefId !== "all",
    filters.jobGradeRefId !== "all",
    filters.statusFilter !== "all",
    filters.leadershipFilter !== "all",
  ].some(Boolean)
  const toggleActive = (item: { refId: string; isActive: boolean }) =>
    item.isActive
      ? void mutations.deactivatePosition(item.refId)
      : void mutations.activatePosition(item.refId)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <PositionsToolbar
        legalEntityRefId={activeLegalEntityRefId}
        legalEntityOptions={leOptions.options}
        keyword={filters.keyword}
        orgUnitRefId={filters.orgUnitRefId}
        unitOptions={unitOptions.options}
        jobRefId={filters.jobRefId}
        jobOptions={jobOptions.options}
        jobGradeRefId={filters.jobGradeRefId}
        gradeOptions={gradeOptions.options}
        leadershipFilter={filters.leadershipFilter}
        statusFilter={filters.statusFilter}
        hasFilters={hasFilters}
        onLegalEntityChange={(v) => {
          setActiveLegalEntityRefId(v)
          patch({ orgUnitRefId: "all" })
        }}
        onKeywordChange={(keyword) => patch({ keyword })}
        onOrgUnitChange={(orgUnitRefId) => patch({ orgUnitRefId })}
        onJobChange={(jobRefId) => patch({ jobRefId })}
        onGradeChange={(jobGradeRefId) => patch({ jobGradeRefId })}
        onLeadershipChange={(leadershipFilter) => patch({ leadershipFilter })}
        onStatusChange={(statusFilter) => patch({ statusFilter })}
        onClear={() => setFilters(INITIAL_FILTERS)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <PositionsBody
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          items={listQuery.paged.items}
          onRetry={() => void listQuery.refetch()}
          onCreate={onOpenCreate}
          onInspect={onInspect}
          onOpenFullPage={onOpenFullPage}
          onEdit={onEdit}
          onToggleActive={toggleActive}
          onDelete={(i) => onDelete({ refId: i.refId, label: `${i.code} — ${i.title}` })}
        />
      </div>
      <OrgPagination
        pageNumber={listQuery.paged.pageNumber}
        totalPages={listQuery.paged.totalPages}
        totalCount={listQuery.paged.totalCount}
        itemLabel={_adminOrgT("orgUi.positions.pagination.itemLabel")}
        hasPrevious={listQuery.paged.hasPrevious}
        hasNext={listQuery.paged.hasNext}
        onPageChange={(pageNumber) => setFilters((p) => ({ ...p, pageNumber }))}
      />
    </div>
  )
}
