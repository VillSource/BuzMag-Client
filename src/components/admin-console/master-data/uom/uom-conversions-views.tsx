import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { UomConversionDto } from "@/api/generated/types/UomConversionDto"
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

export function UomConversionsMobileList({
  items,
  onSelect,
}: Readonly<{
  items: UomConversionDto[]
  onSelect: (item: UomConversionDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      {items.map((item) => (
        <button
          key={item.refId}
          type="button"
          onClick={() => onSelect(item)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50"
        >
          <div className="min-w-0">
            <div className="font-mono text-sm font-semibold">
              1 {item.fromUomCode} = {item.factor} {item.toUomCode}
            </div>
            {item.description && (
              <p className="truncate text-xs text-muted-foreground">{item.description}</p>
            )}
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

export function UomConversionsTable({
  items,
  onSelect,
}: Readonly<{
  items: UomConversionDto[]
  onSelect: (item: UomConversionDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("adminConsole.text.k9151f8433f", { defaultValue: "Conversion" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k451edd79bd", { defaultValue: "Factor" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kbbe739383e", { defaultValue: "Inverse" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k55f8ebc805", { defaultValue: "Description" })}
          </TableHead>
          <TableHead className="pr-6 text-right">
            {_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.refId} className="cursor-pointer" onClick={() => onSelect(item)}>
            <TableCell className="pl-6 font-mono font-medium">
              {item.fromUomCode} → {item.toUomCode}
            </TableCell>
            <TableCell className="font-mono tabular-nums">{item.factor}</TableCell>
            <TableCell className="text-xs">
              {item.allowInverse
                ? _adminOrgT("adminConsole.text.k77c7b4909d", { defaultValue: "Allowed" })
                : _adminOrgT("adminConsole.text.k4596fe1e8e", { defaultValue: "One-way" })}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {item.description ?? "—"}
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

export function UomConversionDetailPanel({
  selected,
  onClose,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  selected: UomConversionDto | null
  onClose: () => void
  onEdit: (item: UomConversionDto) => void
  onToggleActive: (item: UomConversionDto) => void
  onDelete: (item: UomConversionDto) => void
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
      title={selected ? `${selected.fromUomCode} → ${selected.toUomCode}` : ""}
      description={
        selected
          ? `1 ${selected.fromUomCode} = ${selected.factor} ${selected.toUomCode}`
          : undefined
      }
    >
      {selected && (
        <div className="flex flex-col gap-4 overflow-y-auto p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <MasterDataStatusBadges isActive={selected.isActive} />
            <MasterDataDetailActions
              isActive={selected.isActive}
              onEdit={() => onEdit(selected)}
              onToggleActive={() => onToggleActive(selected)}
              onDelete={() => onDelete(selected)}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "From UoM", value: selected.fromUomCode, mono: true },
              { label: "To UoM", value: selected.toUomCode, mono: true },
              { label: "Factor", value: String(selected.factor), mono: true },
              {
                label: "Allow Inverse",
                value: selected.allowInverse
                  ? _adminOrgT("adminUi.shared.values.yes")
                  : _adminOrgT("adminUi.shared.values.no"),
              },
              { label: "Description", value: selected.description, fullWidth: true },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
