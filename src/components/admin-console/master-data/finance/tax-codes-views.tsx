import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { TaxCodeDto } from "@/api/generated/types/TaxCodeDto"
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

export function TaxCodesMobileList({
  items,
  onSelect,
}: Readonly<{
  items: TaxCodeDto[]
  onSelect: (item: TaxCodeDto) => void
}>) {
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
              {item.taxType} · {item.rate}%
            </p>
          </div>
          <MasterDataStatusBadges isActive={item.isActive} isDefault={item.isDefault} />
        </button>
      ))}
    </>
  )
}

export function TaxCodesTable({
  items,
  onSelect,
}: Readonly<{
  items: TaxCodeDto[]
  onSelect: (item: TaxCodeDto) => void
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
            {_adminOrgT("adminConsole.text.k3deb745651", { defaultValue: "Type" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k3a9c736b31", { defaultValue: "Rate" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.ka7b93d2128", { defaultValue: "Mode" })}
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
            <TableCell>
              <Badge variant="outline">{item.taxType}</Badge>
            </TableCell>
            <TableCell className="font-mono tabular-nums">{item.rate}%</TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {item.isInclusive
                ? _adminOrgT("adminConsole.text.ka878d2c74b", { defaultValue: "Inclusive" })
                : _adminOrgT("adminConsole.text.k7a549a1696", { defaultValue: "Exclusive" })}
            </TableCell>
            <TableCell className="pr-6 text-right">
              <div className="flex justify-end">
                <MasterDataStatusBadges isActive={item.isActive} isDefault={item.isDefault} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function TaxCodeDetailPanel({
  selected,
  isSettingDefault,
  onClose,
  onSetDefault,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  selected: TaxCodeDto | null
  isSettingDefault: boolean
  onClose: () => void
  onSetDefault: (item: TaxCodeDto) => void
  onEdit: (item: TaxCodeDto) => void
  onToggleActive: (item: TaxCodeDto) => void
  onDelete: (item: TaxCodeDto) => void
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
              isDefault={selected.isDefault}
              isSystemSeeded={selected.isSystemSeeded}
            />
            <MasterDataDetailActions
              isActive={selected.isActive}
              isDefault={selected.isDefault}
              isSettingDefault={isSettingDefault}
              onSetDefault={() => onSetDefault(selected)}
              onEdit={() => onEdit(selected)}
              onToggleActive={() => onToggleActive(selected)}
              onDelete={() => onDelete(selected)}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "Code", value: selected.code, mono: true },
              { label: "Tax Type", value: selected.taxType },
              { label: "Rate", value: `${selected.rate}%`, mono: true },
              { label: "Rounding Mode", value: selected.roundingMode },
              {
                label: "Calculation",
                value: selected.isInclusive
                  ? _adminOrgT("adminUi.masterData.finance.taxCodes.values.taxInclusive")
                  : _adminOrgT("adminUi.masterData.finance.taxCodes.values.taxExclusive"),
              },
              {
                label: "Recoverable",
                value: selected.isRecoverable
                  ? _adminOrgT("adminUi.shared.values.yes")
                  : _adminOrgT("adminUi.shared.values.no"),
              },
              { label: "Sales GL Account", value: selected.salesGlAccountCode, mono: true },
              { label: "Purchase GL Account", value: selected.purchaseGlAccountCode, mono: true },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
