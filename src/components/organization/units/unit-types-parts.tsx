import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { LayersIcon, PlusIcon } from "lucide-react"
import type { OrganizationUnitTypeDetailResponse } from "@/api/generated/types/OrganizationUnitTypeDetailResponse"
import type { OrganizationUnitTypeSummaryResponse } from "@/api/generated/types/OrganizationUnitTypeSummaryResponse"
import {
  OrgDetailRow,
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
  OrgSearchInput,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { UnitTypesTable } from "@/components/organization/units/unit-types-table"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { UnitTypeFilters } from "@/hooks/use-org-unit-types"
import { formatOrgDate, toSafeNumber } from "@/lib/organization/org-api-parsers"

export function UnitTypesToolbar({
  filters,
  onPatch,
  onOpenCreate,
}: Readonly<{
  filters: UnitTypeFilters
  onPatch: (patch: Partial<UnitTypeFilters>) => void
  onOpenCreate: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <OrgSearchInput
        value={filters.keyword}
        placeholder={_adminOrgT("organization.text.kbdd64136c3", {
          defaultValue: "Search unit types...",
        })}
        onChange={(keyword) => onPatch({ keyword, pageNumber: 1 })}
        className="min-w-44 flex-1 sm:max-w-xs"
      />
      <Select
        value={filters.statusFilter}
        onValueChange={(v) =>
          onPatch({
            statusFilter: (v ?? "all") as UnitTypeFilters["statusFilter"],
            pageNumber: 1,
          })
        }
      >
        <SelectTrigger className="w-32">
          <SelectValue
            placeholder={_adminOrgT("organization.text.kbae7d5be70", { defaultValue: "Status" })}
          />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {_adminOrgT("organization.text.k543fccc982", { defaultValue: "All status" })}
          </SelectItem>
          <SelectItem value="active">
            {_adminOrgT("organization.text.ka733b809d2", { defaultValue: "Active" })}
          </SelectItem>
          <SelectItem value="inactive">
            {_adminOrgT("organization.text.k09af574c7f", { defaultValue: "Inactive" })}
          </SelectItem>
        </SelectContent>
      </Select>
      <Button type="button" size="sm" className="ml-auto" onClick={onOpenCreate}>
        <PlusIcon />
        {_adminOrgT("organization.text.kb436c25fc1", { defaultValue: "Add unit type" })}
      </Button>
    </div>
  )
}

export function UnitTypeInspectPanel({
  inspectRefId,
  detail,
  onClose,
  onOpenFullPage,
}: Readonly<{
  inspectRefId: string | null
  detail: OrganizationUnitTypeDetailResponse | undefined
  onClose: () => void
  onOpenFullPage: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const rows = detail
    ? [
        { label: "Code", value: detail.code },
        { label: "Name", value: detail.name },
        { label: "International name", value: detail.intlName },
        { label: "Level", value: toSafeNumber(detail.level) },
        { label: "Status", value: <OrgStatusBadge active={detail.isActive} /> },
        { label: "Description", value: detail.description || "—" },
        { label: "Created", value: formatOrgDate(detail.createdOnUtc) },
      ]
    : []

  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => !o && onClose()}
      title={detail?.name ?? _adminOrgT("orgUi.unitTypes.inspect.title")}
      description={detail?.code}
      onOpenFullPage={inspectRefId ? () => onOpenFullPage(inspectRefId) : undefined}
    >
      <div className="divide-y p-4">
        {rows.map((row) => (
          <OrgDetailRow key={row.label} label={row.label} value={row.value} />
        ))}
      </div>
    </OrgResponsivePanel>
  )
}

export function UnitTypesBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: OrganizationUnitTypeSummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (item: OrganizationUnitTypeSummaryResponse) => void
  onToggleActive: (item: OrganizationUnitTypeSummaryResponse) => void
  onDelete: (item: OrganizationUnitTypeSummaryResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.k38e5df6586", {
          defaultValue: "Could not load unit types",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<LayersIcon />}
        title={_adminOrgT("organization.text.k7bdd51e638", { defaultValue: "No unit types yet" })}
        description={_adminOrgT("organization.text.kcb8a4b5191", {
          defaultValue: "Create unit types (Division, Department, Team) before structuring units.",
        })}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {_adminOrgT("organization.text.kb436c25fc1", { defaultValue: "Add unit type" })}
          </Button>
        }
      />
    )
  }
  return (
    <UnitTypesTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}
