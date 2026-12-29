import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { MapPinIcon, PlusIcon } from "lucide-react"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import { RegionFormModal } from "@/components/admin-console/master-data/geography/region-form-modal"
import {
  RegionDetailPanel,
  RegionsMobileList,
  RegionsTable,
} from "@/components/admin-console/master-data/geography/regions-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useRegionMutations, useRegionsQuery } from "@/hooks/use-master-data-geography"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function RegionsToolbar({
  search,
  countryCode,
  regionType,
  status,
  onSearch,
  onCountry,
  onRegionType,
  onStatus,
  onAdd,
}: Readonly<{
  search: string
  countryCode: string | null
  regionType: string | null
  status: string
  onSearch: (v: string) => void
  onCountry: (v: string | null) => void
  onRegionType: (v: string | null) => void
  onStatus: (v: string) => void
  onAdd: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={search}
        placeholder={_adminOrgT("adminConsole.text.kc9b913b187", {
          defaultValue: "Search regions…",
        })}
        onChange={onSearch}
      />
      <MasterDataLookupSelect
        lookupKey="countries"
        value={countryCode}
        onChange={onCountry}
        placeholder={_adminOrgT("adminConsole.text.kb5fccc286f", { defaultValue: "All countries" })}
        title={_adminOrgT("adminConsole.text.k77db53b36d", { defaultValue: "Filter by Country" })}
        className="w-44"
      />
      <MasterDataEnumSelect
        enumKey="regionTypes"
        value={regionType}
        onChange={onRegionType}
        placeholder={_adminOrgT("adminConsole.text.k30c8a0fc9c", { defaultValue: "All types" })}
        title={_adminOrgT("adminConsole.text.ke7eecce9e0", {
          defaultValue: "Filter by Region Type",
        })}
        className="w-40"
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        {_adminOrgT("adminConsole.text.k8ac55b49e8", { defaultValue: "Add Region" })}
      </Button>
    </div>
  )
}

export function RegionsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [countryCode, setCountryCode] = React.useState<string | null>(null)
  const [regionType, setRegionType] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<RegionDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<RegionDto | null>(null)
  const [deleting, setDeleting] = React.useState<RegionDto | null>(null)

  const keyword = useDebouncedValue(search, 250)
  const query = useRegionsQuery({
    pageNumber: page,
    keyword,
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
    if (!deleting) {
      return
    }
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RegionsToolbar
        search={search}
        countryCode={countryCode}
        regionType={regionType}
        status={status}
        onSearch={(v) => {
          setSearch(v)
          setPage(1)
        }}
        onCountry={(v) => {
          setCountryCode(v)
          setPage(1)
        }}
        onRegionType={(v) => {
          setRegionType(v)
          setPage(1)
        }}
        onStatus={(v) => {
          setStatus(v)
          setPage(1)
        }}
        onAdd={() => {
          setEditing(null)
          setFormOpen(true)
        }}
      />
      <MasterDataListViewport
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={query.items.length === 0}
        errorTitle="Failed to load regions"
        errorDescription="Could not fetch regions."
        onRetry={() => void query.refetch()}
        emptyIcon={<MapPinIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k7ad7d1653f", {
          defaultValue: "No regions found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k571da2996e", {
          defaultValue: "Create a region or adjust your filters.",
        })}
        mobileContent={<RegionsMobileList items={query.items} onSelect={setSelected} />}
        desktopContent={<RegionsTable items={query.items} onSelect={setSelected} />}
      />
      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="regions"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <RegionDetailPanel
        selected={selected}
        isToggling={mutations.activate.isPending || mutations.deactivate.isPending}
        onClose={() => setSelected(null)}
        onEdit={(item) => {
          setEditing(item)
          setFormOpen(true)
        }}
        onToggleActive={handleToggleActive}
        onDelete={setDeleting}
      />
      <RegionFormModal open={formOpen} editing={editing} onOpenChange={setFormOpen} />
      <AdminDeleteDialog
        open={Boolean(deleting)}
        title={_adminOrgT("adminConsole.text.k4188e548e4", { defaultValue: "Delete region?" })}
        targetName={deleting ? `${deleting.code} (${deleting.name})` : ""}
        description="will be permanently deleted if not referenced."
        isPending={mutations.remove.isPending}
        onOpenChange={(o) => {
          if (!o) {
            setDeleting(null)
          }
        }}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
