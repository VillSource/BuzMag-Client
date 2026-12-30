import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlusIcon } from "lucide-react"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import { RegionFormModal } from "@/components/admin-console/master-data/geography/region-form-modal"
import { RegionDetailPanel } from "@/components/admin-console/master-data/geography/regions-views"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"

export function RegionsToolbar({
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

export function RegionsOverlays({
  selected,
  formOpen,
  editing,
  deleting,
  isToggling,
  isDeleting,
  onCloseDetail,
  onEdit,
  onToggleActive,
  onRequestDelete,
  onFormOpenChange,
  onCancelDelete,
  onConfirmDelete,
}: Readonly<{
  selected: RegionDto | null
  formOpen: boolean
  editing: RegionDto | null
  deleting: RegionDto | null
  isToggling: boolean
  isDeleting: boolean
  onCloseDetail: () => void
  onEdit: (item: RegionDto) => void
  onToggleActive: (item: RegionDto) => void
  onRequestDelete: (item: RegionDto) => void
  onFormOpenChange: (open: boolean) => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <RegionDetailPanel
        selected={selected}
        isToggling={isToggling}
        onClose={onCloseDetail}
        onEdit={onEdit}
        onToggleActive={onToggleActive}
        onDelete={onRequestDelete}
      />
      <RegionFormModal open={formOpen} editing={editing} onOpenChange={onFormOpenChange} />
      <AdminDeleteDialog
        open={Boolean(deleting)}
        title={_adminOrgT("adminConsole.text.k4188e548e4", { defaultValue: "Delete region?" })}
        targetName={deleting ? `${deleting.code} (${deleting.name})` : ""}
        description="will be permanently deleted if not referenced."
        isPending={isDeleting}
        onOpenChange={(o) => {
          if (!o) onCancelDelete()
        }}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}
