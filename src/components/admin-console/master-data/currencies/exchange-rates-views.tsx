import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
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

export function ExchangeRatesMobileList({
  items,
  onSelect,
}: Readonly<{
  items: ExchangeRateDto[]
  onSelect: (item: ExchangeRateDto) => void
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
            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold">
              <MasterDataFlag kind="currency" code={item.baseCurrencyCode} />
              <span>{item.baseCurrencyCode}</span>
              <span className="text-muted-foreground">→</span>
              <MasterDataFlag kind="currency" code={item.targetCurrencyCode} />
              <span>{item.targetCurrencyCode}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {item.rate} (×{item.unitMultiplier}) · {item.effectiveDate}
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

export function ExchangeRatesTable({
  items,
  onSelect,
}: Readonly<{
  items: ExchangeRateDto[]
  onSelect: (item: ExchangeRateDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("adminConsole.text.k2537f88ac2", { defaultValue: "Pair" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k3deb745651", { defaultValue: "Type" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k3a9c736b31", { defaultValue: "Rate" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k120d939851", { defaultValue: "Effective Date" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k6da13addb0", { defaultValue: "Source" })}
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
              <span className="inline-flex items-center gap-1.5">
                <MasterDataFlag kind="currency" code={item.baseCurrencyCode} />
                <span>{item.baseCurrencyCode}</span>
                <span className="text-muted-foreground">→</span>
                <MasterDataFlag kind="currency" code={item.targetCurrencyCode} />
                <span>{item.targetCurrencyCode}</span>
              </span>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{item.rateType}</Badge>
            </TableCell>
            <TableCell className="font-mono tabular-nums">
              {item.rate}
              {Number(item.unitMultiplier) > 1
                ? _adminOrgT("adminUi.masterData.currencies.exchangeRates.perUnitMultiplier", {
                    multiplier: item.unitMultiplier,
                  })
                : ""}
            </TableCell>
            <TableCell className="text-xs tabular-nums">{item.effectiveDate}</TableCell>
            <TableCell className="text-xs text-muted-foreground">{item.source ?? "—"}</TableCell>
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

export function ExchangeRateDetailPanel({
  selected,
  onClose,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  selected: ExchangeRateDto | null
  onClose: () => void
  onEdit: (item: ExchangeRateDto) => void
  onToggleActive: (item: ExchangeRateDto) => void
  onDelete: (item: ExchangeRateDto) => void
}>) {
  return (
    <AdminResponsivePanel
      open={Boolean(selected)}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      title={selected ? `${selected.baseCurrencyCode} → ${selected.targetCurrencyCode}` : ""}
      description={selected ? `${selected.rateType} · ${selected.effectiveDate}` : undefined}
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
              {
                label: "Base Currency",
                value: (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <MasterDataFlag kind="currency" code={selected.baseCurrencyCode} />
                    {selected.baseCurrencyCode}
                  </span>
                ),
              },
              {
                label: "Target Currency",
                value: (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <MasterDataFlag kind="currency" code={selected.targetCurrencyCode} />
                    {selected.targetCurrencyCode}
                  </span>
                ),
              },
              { label: "Rate Type", value: selected.rateType },
              { label: "Rate", value: String(selected.rate), mono: true },
              { label: "Unit Multiplier", value: String(selected.unitMultiplier) },
              { label: "Effective Date", value: selected.effectiveDate },
              { label: "Expiry Date", value: selected.expiryDate },
              { label: "Source", value: selected.source },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
