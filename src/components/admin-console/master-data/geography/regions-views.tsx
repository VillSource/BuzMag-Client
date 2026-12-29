import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import {
  MasterDataDetailGrid,
  MasterDataStatusBadges,
} from "@/components/admin-console/master-data/shared/master-data-detail-grid"
import { MasterDataDetailActions } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { MasterDataFlag } from "@/components/shared/master-data-flag"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function RegionsMobileList({
  items,
  onSelect,
}: Readonly<{
  items: RegionDto[]
  onSelect: (item: RegionDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      {items.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => onSelect(item)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MasterDataFlag kind="country" code={item.countryAlpha2Code} />
              <span className="font-mono text-xs font-semibold">{item.code}</span>
              <span className="truncate text-sm font-medium">{item.name}</span>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {item.countryAlpha2Code} · {item.regionType}
            </p>
          </div>
          <Badge variant={item.isActive ? "default" : "secondary"}>
            {item.isActive
              ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
              : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
          </Badge>
        </button>
      ))}
    </>
  )
}

export function RegionsTable({
  items,
  onSelect,
}: Readonly<{
  items: RegionDto[]
  onSelect: (item: RegionDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("adminConsole.text.kadac69379a", { defaultValue: "Code" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k709a23220f", { defaultValue: "Name" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kd523ebbd10", { defaultValue: "Country" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k3deb745651", { defaultValue: "Type" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k23d692f07a", { defaultValue: "Parent" })}
          </TableHead>
          <TableHead className="pr-6 text-right">
            {_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.code} className="cursor-pointer" onClick={() => onSelect(item)}>
            <TableCell className="pl-6 font-mono font-medium">{item.code}</TableCell>
            <TableCell>
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">{item.internationalName}</div>
            </TableCell>
            <TableCell className="font-mono text-xs">
              <span className="inline-flex items-center gap-1.5">
                <MasterDataFlag kind="country" code={item.countryAlpha2Code} />
                {item.countryAlpha2Code}
              </span>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{item.regionType}</Badge>
            </TableCell>
            <TableCell className="font-mono text-xs">{item.parentRegionCode ?? "—"}</TableCell>
            <TableCell className="pr-6 text-right">
              <Badge variant={item.isActive ? "default" : "secondary"}>
                {item.isActive
                  ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                  : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function RegionDetailPanel({
  selected,
  isToggling,
  onClose,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  selected: RegionDto | null
  isToggling: boolean
  onClose: () => void
  onEdit: (item: RegionDto) => void
  onToggleActive: (item: RegionDto) => void
  onDelete: (item: RegionDto) => void
}>) {
  return (
    <AdminResponsivePanel
      open={Boolean(selected)}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      title={selected ? `${selected.code} — ${selected.name}` : ""}
      description={selected?.internationalName}
    >
      {selected && (
        <div className="flex flex-col gap-4 overflow-y-auto p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <MasterDataStatusBadges
              isActive={selected.isActive}
              isSystemSeeded={selected.isSystemSeeded}
            />
            <MasterDataDetailActions
              isActive={selected.isActive}
              isTogglingActive={isToggling}
              onEdit={() => onEdit(selected)}
              onToggleActive={() => onToggleActive(selected)}
              onDelete={() => onDelete(selected)}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "Region Code", value: selected.code, mono: true },
              {
                label: "Country",
                value: (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <MasterDataFlag kind="country" code={selected.countryAlpha2Code} />
                    {selected.countryAlpha2Code}
                  </span>
                ),
              },
              { label: "Region Type", value: selected.regionType },
              { label: "Parent Region", value: selected.parentRegionCode, mono: true },
              { label: "Postal Prefix", value: selected.postalCodePrefix, mono: true },
              { label: "Sort Order", value: String(selected.sortOrder) },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
