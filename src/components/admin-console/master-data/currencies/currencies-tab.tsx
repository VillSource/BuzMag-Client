import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CoinsIcon } from "lucide-react"
import type { CurrencyDto } from "@/api/generated/types/CurrencyDto"
import {
  MasterDataDetailGrid,
  MasterDataStatusBadges,
} from "@/components/admin-console/master-data/shared/master-data-detail-grid"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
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
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useCurrenciesQuery } from "@/hooks/use-master-data-currencies"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function CurrenciesTable({
  items,
  onSelect,
}: Readonly<{
  items: CurrencyDto[]
  onSelect: (item: CurrencyDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24 pl-6">
            {_adminOrgT("adminConsole.text.kadac69379a", { defaultValue: "Code" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k709a23220f", { defaultValue: "Name" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k3f84ef531f", { defaultValue: "Symbol" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k2a4e3cb3c6", { defaultValue: "Decimals" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k905cc37924", { defaultValue: "Rounding" })}
          </TableHead>
          <TableHead className="pr-6 text-right">
            {_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.code} className="cursor-pointer" onClick={() => onSelect(item)}>
            <TableCell className="pl-6 font-mono font-medium">
              <span className="inline-flex items-center gap-2">
                <MasterDataFlag kind="currency" code={item.code} />
                {item.code}
              </span>
            </TableCell>
            <TableCell>
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">{item.internationalName}</div>
            </TableCell>
            <TableCell className="font-medium">{item.symbol}</TableCell>
            <TableCell className="tabular-nums">{item.decimalPlaces}</TableCell>
            <TableCell className="text-xs">{item.roundingMode}</TableCell>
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

function CurrencyDetailPanel({
  selected,
  onClose,
}: Readonly<{
  selected: CurrencyDto | null
  onClose: () => void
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
          <div className="flex items-center gap-2">
            <MasterDataFlag kind="currency" code={selected.code} className="h-4 w-6" />
            <MasterDataStatusBadges
              isActive={selected.isActive}
              isSystemSeeded={selected.isSystemSeeded}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "ISO 4217 Code", value: selected.code, mono: true },
              { label: "Numeric Code", value: selected.numericCode, mono: true },
              { label: "Symbol", value: selected.symbol },
              {
                label: "Symbol Position",
                value: selected.symbolBeforeAmount
                  ? _adminOrgT("adminUi.masterData.currencies.values.beforeAmount")
                  : _adminOrgT("adminUi.masterData.currencies.values.afterAmount"),
              },
              { label: "Decimal Places", value: String(selected.decimalPlaces) },
              { label: "Rounding Mode", value: selected.roundingMode },
              {
                label: "Cash Rounding Increment",
                value: String(selected.cashRoundingIncrement),
              },
              { label: "Sort Order", value: String(selected.sortOrder) },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}

export function CurrenciesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<CurrencyDto | null>(null)
  const keyword = useDebouncedValue(search, 250)

  const query = useCurrenciesQuery({
    pageNumber: page,
    keyword,
    isActive: parseActiveFilter(status),
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <AdminSearchInput
          value={search}
          placeholder={_adminOrgT("adminConsole.text.k647afc4d98", {
            defaultValue: "Search currencies by code or name…",
          })}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
        />
        <MasterDataStatusFilter
          value={status}
          onChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
        />
      </div>

      <MasterDataListViewport
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={query.items.length === 0}
        errorTitle={_adminOrgT("adminUi.masterData.currencies.errors.loadTitle")}
        errorDescription={_adminOrgT("adminUi.masterData.currencies.errors.loadDescription")}
        onRetry={() => void query.refetch()}
        emptyIcon={<CoinsIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k008ae3bfb1", {
          defaultValue: "No currencies found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.kc8eef0aec0", {
          defaultValue: "Try adjusting your search or seed default master data.",
        })}
        mobileContent={query.items.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => setSelected(item)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <MasterDataFlag kind="currency" code={item.code} />
                <span className="font-mono text-xs font-semibold">{item.code}</span>
                <span className="text-xs text-muted-foreground">{item.symbol}</span>
                <span className="truncate text-sm font-medium">{item.name}</span>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {item.internationalName} ·{" "}
                {_adminOrgT("adminUi.masterData.currencies.decimalsCount", {
                  count: item.decimalPlaces,
                })}
              </p>
            </div>
            <Badge variant={item.isActive ? "default" : "secondary"}>
              {item.isActive
                ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
            </Badge>
          </button>
        ))}
        desktopContent={<CurrenciesTable items={query.items} onSelect={setSelected} />}
      />

      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.currencies.paginationLabel")}
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <CurrencyDetailPanel selected={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
