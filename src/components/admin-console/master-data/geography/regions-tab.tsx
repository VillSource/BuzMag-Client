import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { MapPinIcon } from "lucide-react"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import {
  RegionsOverlays,
  RegionsToolbar,
} from "@/components/admin-console/master-data/geography/regions-tab-sections"
import {
  RegionsMobileList,
  RegionsTable,
} from "@/components/admin-console/master-data/geography/regions-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useRegionMutations, useRegionsQuery } from "@/hooks/use-master-data-geography"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function useRegionsTabState() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [countryCode, setCountryCode] = React.useState<string | null>(null)
  const [regionType, setRegionType] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<RegionDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<RegionDto | null>(null)
  const [deleting, setDeleting] = React.useState<RegionDto | null>(null)

  const query = useRegionsQuery({
    pageNumber: page,
    keyword: useDebouncedValue(search, 250),
    countryCode,
    regionType,
    isActive: parseActiveFilter(status),
  })
  const mutations = useRegionMutations()

  const handleToggleActive = (item: RegionDto) => {
    const target = item.isActive ? mutations.deactivate : mutations.activate
    target.mutate(
      { path: { code: item.code } },
      {
        onSuccess: () =>
          setSelected((prev) =>
            prev?.code === item.code ? { ...prev, isActive: !item.isActive } : prev
          ),
      }
    )
  }

  const handleDeleteConfirm = () => {
    if (!deleting) return
    mutations.remove.mutate(
      { path: { code: deleting.code } },
      {
        onSuccess: () => {
          setDeleting(null)
          setSelected(null)
        },
      }
    )
  }

  return {
    setPage,
    search,
    setSearch,
    countryCode,
    setCountryCode,
    regionType,
    setRegionType,
    status,
    setStatus,
    selected,
    setSelected,
    formOpen,
    setFormOpen,
    editing,
    setEditing,
    deleting,
    setDeleting,
    query,
    mutations,
    handleToggleActive,
    handleDeleteConfirm,
  }
}

export function RegionsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const s = useRegionsTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RegionsToolbar
        search={s.search}
        countryCode={s.countryCode}
        regionType={s.regionType}
        status={s.status}
        onSearch={(v) => {
          s.setSearch(v)
          s.setPage(1)
        }}
        onCountry={(v) => {
          s.setCountryCode(v)
          s.setPage(1)
        }}
        onRegionType={(v) => {
          s.setRegionType(v)
          s.setPage(1)
        }}
        onStatus={(v) => {
          s.setStatus(v)
          s.setPage(1)
        }}
        onAdd={() => {
          s.setEditing(null)
          s.setFormOpen(true)
        }}
      />
      <MasterDataListViewport
        isLoading={s.query.isLoading}
        isError={s.query.isError}
        isEmpty={s.query.items.length === 0}
        errorTitle={_adminOrgT("adminUi.masterData.geography.regions.errors.loadTitle")}
        errorDescription={_adminOrgT("adminUi.masterData.geography.regions.errors.loadDescription")}
        onRetry={() => void s.query.refetch()}
        emptyIcon={<MapPinIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k7ad7d1653f", {
          defaultValue: "No regions found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k571da2996e", {
          defaultValue: "Create a region or adjust your filters.",
        })}
        mobileContent={<RegionsMobileList items={s.query.items} onSelect={s.setSelected} />}
        desktopContent={<RegionsTable items={s.query.items} onSelect={s.setSelected} />}
      />
      <AdminPagination
        pageNumber={s.query.meta.pageNumber}
        totalPages={s.query.meta.totalPages}
        totalCount={s.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.geography.regions.paginationLabel")}
        hasPrevious={s.query.meta.hasPrevious}
        hasNext={s.query.meta.hasNext}
        onPageChange={s.setPage}
      />
      <RegionsOverlays
        selected={s.selected}
        formOpen={s.formOpen}
        editing={s.editing}
        deleting={s.deleting}
        isToggling={s.mutations.activate.isPending || s.mutations.deactivate.isPending}
        isDeleting={s.mutations.remove.isPending}
        onCloseDetail={() => s.setSelected(null)}
        onEdit={(item) => {
          s.setEditing(item)
          s.setFormOpen(true)
        }}
        onToggleActive={s.handleToggleActive}
        onRequestDelete={s.setDeleting}
        onFormOpenChange={s.setFormOpen}
        onCancelDelete={() => s.setDeleting(null)}
        onConfirmDelete={s.handleDeleteConfirm}
      />
    </div>
  )
}
