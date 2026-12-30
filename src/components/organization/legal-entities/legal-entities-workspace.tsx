import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon, XIcon } from "lucide-react"
import {
  LegalEntitiesBody,
  LegalEntitiesOverlays,
} from "@/components/organization/legal-entities/legal-entities-workspace-parts"
import { OrgPagination, OrgSearchInput } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  useOrgLegalEntitiesQuery,
  useOrgLegalEntityDetailQuery,
  useOrgLegalEntityMutations,
  type LegalEntityFilters,
} from "@/hooks/use-org-legal-entities"

const INITIAL_FILTERS: LegalEntityFilters = {
  pageNumber: 1,
  pageSize: 10,
  keyword: "",
  countryCode: "",
}

function LegalEntitiesToolbar({
  isMobile,
  filters,
  onChange,
  onReset,
  onOpenCreate,
}: Readonly<{
  isMobile: boolean
  filters: LegalEntityFilters
  onChange: (patch: Partial<LegalEntityFilters>) => void
  onReset: () => void
  onOpenCreate: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const hasFilters = Boolean(filters.keyword.trim() || filters.countryCode.trim())
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={filters.keyword}
        placeholder={_adminOrgT("organization.text.k03f93d1c3c", {
          defaultValue: "Search code, name, or tax ID...",
        })}
        onChange={(keyword) => onChange({ keyword, pageNumber: 1 })}
        className="min-w-44 flex-1 sm:max-w-xs"
      />
      <Input
        value={filters.countryCode}
        placeholder={_adminOrgT("organization.text.k204aca0e8c", {
          defaultValue: "Country (e.g. TH)",
        })}
        className="h-8 w-28 uppercase"
        onChange={(e) => onChange({ countryCode: e.target.value, pageNumber: 1 })}
      />
      {hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <XIcon />
          {_adminOrgT("organization.text.k719ea396ad", { defaultValue: "Clear" })}
        </Button>
      )}
      {isMobile && (
        <Button
          type="button"
          size="icon"
          aria-label={_adminOrgT("organization.text.k7b89950092", {
            defaultValue: "Add legal entity",
          })}
          className="ml-auto shrink-0"
          onClick={onOpenCreate}
        >
          <PlusIcon />
        </Button>
      )}
    </div>
  )
}

function LegalEntitiesListSection({
  isMobile,
  filters,
  listQuery,
  onChangeFilters,
  onResetFilters,
  onOpenCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onDelete,
}: Readonly<{
  isMobile: boolean
  filters: LegalEntityFilters
  listQuery: ReturnType<typeof useOrgLegalEntitiesQuery>
  onChangeFilters: (patch: Partial<LegalEntityFilters>) => void
  onResetFilters: () => void
  onOpenCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onDelete: (target: { refId: string; label: string }) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const paged = listQuery.paged
  return (
    <>
      <LegalEntitiesToolbar
        isMobile={isMobile}
        filters={filters}
        onChange={onChangeFilters}
        onReset={onResetFilters}
        onOpenCreate={onOpenCreate}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <LegalEntitiesBody
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          items={paged.items}
          onRetry={() => void listQuery.refetch()}
          onCreate={onOpenCreate}
          onInspect={(i) => onInspect(i.refId)}
          onOpenFullPage={onOpenFullPage}
          onEdit={onEdit}
          onDelete={(i) => onDelete({ refId: i.refId, label: `${i.code} — ${i.legalName}` })}
        />
      </div>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel={_adminOrgT("orgUi.legalEntities.pagination.itemLabel")}
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={(pageNumber) => onChangeFilters({ pageNumber })}
      />
    </>
  )
}

export function LegalEntitiesWorkspace() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const [filters, setFilters] = React.useState(INITIAL_FILTERS)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [editRefId, setEditRefId] = React.useState<string | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<{
    refId: string
    label: string
  } | null>(null)

  const listQuery = useOrgLegalEntitiesQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
    countryCode: useDebouncedValue(filters.countryCode, 250),
  })
  const detailQuery = useOrgLegalEntityDetailQuery(editRefId ?? inspectRefId)
  const mutations = useOrgLegalEntityMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/organization/legal-entities/$refId", params: { refId } })
  }
  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    try {
      await mutations.deleteLegalEntity(deleteTarget.refId)
      setDeleteTarget(null)
      if (inspectRefId === deleteTarget.refId) {
        setInspectRefId(null)
      }
    } catch {
      // Handled by toast.
    }
  }
  const paged = listQuery.paged

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={_adminOrgT("organization.text.k14b93fbaac", { defaultValue: "Legal Entities" })}
        description={_adminOrgT("organization.text.k36102300e4", {
          defaultValue: "Manage registered companies, company profiles, and tax branches.",
        })}
        count={paged.totalCount}
        action={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <PlusIcon />
            {_adminOrgT("organization.text.k7b89950092", { defaultValue: "Add legal entity" })}
          </Button>
        }
      />
      <LegalEntitiesListSection
        isMobile={isMobile}
        filters={filters}
        listQuery={listQuery}
        onChangeFilters={(patch) => setFilters((p) => ({ ...p, ...patch }))}
        onResetFilters={() => setFilters(INITIAL_FILTERS)}
        onOpenCreate={() => setCreateOpen(true)}
        onInspect={setInspectRefId}
        onOpenFullPage={openFullPage}
        onEdit={setEditRefId}
        onDelete={setDeleteTarget}
      />
      <LegalEntitiesOverlays
        inspectRefId={inspectRefId}
        editRefId={editRefId}
        createOpen={createOpen}
        deleteTarget={deleteTarget}
        detail={detailQuery.data}
        isLoadingDetail={detailQuery.isLoading}
        isDetailError={detailQuery.isError}
        mutations={mutations}
        onRefetchDetail={() => void detailQuery.refetch()}
        onOpenFullPage={openFullPage}
        onCloseInspect={() => setInspectRefId(null)}
        onEdit={setEditRefId}
        onCloseForm={() => {
          setCreateOpen(false)
          setEditRefId(null)
        }}
        onSetDeleteTarget={setDeleteTarget}
        onConfirmDelete={() => void handleConfirmDelete()}
      />
    </div>
  )
}
