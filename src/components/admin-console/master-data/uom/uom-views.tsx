import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { UnitOfMeasureDto } from "@/api/generated/types/UnitOfMeasureDto"
import {
  MasterDataDetailGrid,
  MasterDataStatusBadges,
} from "@/components/admin-console/master-data/shared/master-data-detail-grid"
import { MasterDataDetailActions } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function UomMobileList({
  items,
  onSelect,
}: Readonly<{
  items: UnitOfMeasureDto[]
  onSelect: (item: UnitOfMeasureDto) => void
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
              <span className="font-mono text-xs font-semibold">{item.code}</span>
              <span className="truncate text-sm font-medium">{item.name}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {item.symbol} · {item.dimension}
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

export function UomTable({
  items,
  onSelect,
}: Readonly<{
  items: UnitOfMeasureDto[]
  onSelect: (item: UnitOfMeasureDto) => void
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
            {_adminOrgT("adminConsole.text.k3f84ef531f", { defaultValue: "Symbol" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k45e147abd9", { defaultValue: "Dimension" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k077fe9c54e", { defaultValue: "Base" })}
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
            <TableCell className="font-mono text-xs">{item.symbol}</TableCell>
            <TableCell>
              <Badge variant="outline">{item.dimension}</Badge>
            </TableCell>
            <TableCell className="text-xs">
              {item.isBaseUnit
                ? _adminOrgT("adminConsole.text.k077fe9c54e", { defaultValue: "Base" })
                : "—"}
            </TableCell>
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

export function UomDetailPanel({
  selected,
  onClose,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  selected: UnitOfMeasureDto | null
  onClose: () => void
  onEdit: (item: UnitOfMeasureDto) => void
  onToggleActive: (item: UnitOfMeasureDto) => void
  onDelete: (item: UnitOfMeasureDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
              onEdit={() => onEdit(selected)}
              onToggleActive={() => onToggleActive(selected)}
              onDelete={() => onDelete(selected)}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "Code", value: selected.code, mono: true },
              { label: "Symbol", value: selected.symbol, mono: true },
              { label: "Dimension", value: selected.dimension },
              {
                label: "Base Unit",
                value: selected.isBaseUnit
                  ? _adminOrgT("adminConsole.values.yes")
                  : _adminOrgT("adminConsole.values.no"),
              },
              { label: "Decimal Places", value: String(selected.decimalPlaces) },
              { label: "Rounding Mode", value: selected.roundingMode },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
