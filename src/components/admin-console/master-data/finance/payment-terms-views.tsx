import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { PaymentTermDto } from "@/api/generated/types/PaymentTermDto"
import {
  MasterDataDetailGrid,
  MasterDataStatusBadges,
} from "@/components/admin-console/master-data/shared/master-data-detail-grid"
import { MasterDataDetailActions } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function PaymentTermsMobileList({
  items,
  onSelect,
}: Readonly<{
  items: PaymentTermDto[]
  onSelect: (item: PaymentTermDto) => void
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
              {_adminOrgT("adminConsole.text.k9bb81c2ecc", { defaultValue: "Net" })} {item.netDays}d
              {item.isCashOnDelivery ? " · COD" : ""}
            </p>
          </div>
          <MasterDataStatusBadges isActive={item.isActive} isDefault={item.isDefault} />
        </button>
      ))}
    </>
  )
}

export function PaymentTermsTable({
  items,
  onSelect,
}: Readonly<{
  items: PaymentTermDto[]
  onSelect: (item: PaymentTermDto) => void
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
            {_adminOrgT("adminConsole.text.k047ab9a491", { defaultValue: "Net Days" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kb524936d7a", { defaultValue: "Discount" })}
          </TableHead>
          <TableHead>{_adminOrgT("adminUi.masterData.finance.paymentTerms.columns.cod")}</TableHead>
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
            <TableCell className="tabular-nums">
              {item.netDays}d{item.endOfMonth ? " (EOM)" : ""}
            </TableCell>
            <TableCell className="text-xs tabular-nums">
              {Number(item.discountPercent) > 0
                ? `${item.discountPercent}% / ${item.discountDays}d`
                : "—"}
            </TableCell>
            <TableCell className="text-xs">
              {item.isCashOnDelivery
                ? _adminOrgT("adminUi.shared.values.yes")
                : _adminOrgT("adminUi.shared.values.no")}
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

export function PaymentTermDetailPanel({
  selected,
  isSettingDefault,
  onClose,
  onSetDefault,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  selected: PaymentTermDto | null
  isSettingDefault: boolean
  onClose: () => void
  onSetDefault: (item: PaymentTermDto) => void
  onEdit: (item: PaymentTermDto) => void
  onToggleActive: (item: PaymentTermDto) => void
  onDelete: (item: PaymentTermDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const yesNo = (val: boolean) =>
    val ? _adminOrgT("adminUi.shared.values.yes") : _adminOrgT("adminUi.shared.values.no")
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
              { label: "Net Days", value: String(selected.netDays) },
              { label: "End of Month", value: yesNo(selected.endOfMonth) },
              {
                label: "Early Discount",
                value: _adminOrgT(
                  "adminUi.masterData.finance.paymentTerms.values.discountWithinDays",
                  {
                    percent: selected.discountPercent,
                    days: selected.discountDays,
                  }
                ),
              },
              {
                label: "Cash on Delivery",
                value: yesNo(selected.isCashOnDelivery),
              },
              { label: "Sort Order", value: String(selected.sortOrder) },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
