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
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24 pl-6">Code</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Symbol</TableHead>
          <TableHead>Decimals</TableHead>
          <TableHead>Rounding</TableHead>
          <TableHead className="pr-6 text-right">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow
            key={item.code}
            className="cursor-pointer"
            onClick={() => onSelect(item)}
          >
            <TableCell className="pl-6 font-mono font-medium">
              <span className="inline-flex items-center gap-2">
                <MasterDataFlag kind="currency" code={item.code} />
                {item.code}
              </span>
            </TableCell>
            <TableCell>
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">
                {item.internationalName}
              </div>
            </TableCell>
            <TableCell className="font-medium">{item.symbol}</TableCell>
            <TableCell className="tabular-nums">{item.decimalPlaces}</TableCell>
            <TableCell className="text-xs">{item.roundingMode}</TableCell>
            <TableCell className="pr-6 text-right">
              <Badge variant={item.isActive ? "default" : "secondary"}>
                {item.isActive ? "Active" : "Inactive"}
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
                  ? "Before amount"
                  : "After amount",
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
          placeholder="Search currencies by code or name…"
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
        errorTitle="Failed to load currencies"
        errorDescription="Could not fetch ISO currencies."
        onRetry={() => void query.refetch()}
        emptyIcon={<CoinsIcon />}
        emptyTitle="No currencies found"
        emptyDescription="Try adjusting your search or seed default master data."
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
                <span className="font-mono text-xs font-semibold">
                  {item.code}
                </span>
                <span className="text-xs text-muted-foreground">
                  {item.symbol}
                </span>
                <span className="truncate text-sm font-medium">{item.name}</span>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {item.internationalName} · {item.decimalPlaces} decimals
              </p>
            </div>
            <Badge variant={item.isActive ? "default" : "secondary"}>
              {item.isActive ? "Active" : "Inactive"}
            </Badge>
          </button>
        ))}
        desktopContent={
          <CurrenciesTable items={query.items} onSelect={setSelected} />
        }
      />

      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="currencies"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <CurrencyDetailPanel
        selected={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
