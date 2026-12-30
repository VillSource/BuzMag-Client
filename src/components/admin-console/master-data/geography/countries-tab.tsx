import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { GlobeIcon } from "lucide-react"
import type { CountryDto } from "@/api/generated/types/CountryDto"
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
import { useCountriesQuery } from "@/hooks/use-master-data-geography"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function CountriesTable({
  items,
  onSelect,
}: Readonly<{
  items: CountryDto[]
  onSelect: (item: CountryDto) => void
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
            {_adminOrgT("adminUi.masterData.geography.countries.columns.alpha3")}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k5049e521d2", { defaultValue: "Dial Code" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.ke070de2244", { defaultValue: "Currency" })}
          </TableHead>
          <TableHead className="pr-6 text-right">
            {_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.alpha2Code} className="cursor-pointer" onClick={() => onSelect(item)}>
            <TableCell className="pl-6 font-mono font-medium">
              <span className="inline-flex items-center gap-2">
                <MasterDataFlag kind="country" code={item.alpha2Code} />
                {item.alpha2Code}
              </span>
            </TableCell>
            <TableCell>
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">{item.internationalName}</div>
            </TableCell>
            <TableCell className="font-mono text-xs">{item.alpha3Code}</TableCell>
            <TableCell className="text-xs">{item.phoneDialCode ?? "—"}</TableCell>
            <TableCell className="font-mono text-xs">
              {item.defaultCurrencyCode ? (
                <span className="inline-flex items-center gap-1.5">
                  <MasterDataFlag kind="currency" code={item.defaultCurrencyCode} />
                  {item.defaultCurrencyCode}
                </span>
              ) : (
                "—"
              )}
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

function CountryDetailPanel({
  selected,
  onClose,
}: Readonly<{
  selected: CountryDto | null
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
      title={selected ? `${selected.alpha2Code} — ${selected.name}` : ""}
      description={selected?.internationalName}
    >
      {selected && (
        <div className="flex flex-col gap-4 overflow-y-auto p-4">
          <div className="flex items-center gap-2">
            <MasterDataFlag kind="country" code={selected.alpha2Code} className="h-4 w-6" />
            <MasterDataStatusBadges
              isActive={selected.isActive}
              isSystemSeeded={selected.isSystemSeeded}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "Alpha-2 Code", value: selected.alpha2Code, mono: true },
              { label: "Alpha-3 Code", value: selected.alpha3Code, mono: true },
              { label: "Numeric Code", value: selected.numericCode, mono: true },
              { label: "Dial Code", value: selected.phoneDialCode },
              {
                label: "Default Currency",
                value: selected.defaultCurrencyCode,
                mono: true,
              },
              { label: "Sort Order", value: String(selected.sortOrder) },
              {
                label: "Postal Code Regex",
                value: selected.postalCodeRegex,
                mono: true,
                fullWidth: true,
              },
              {
                label: "Address Format",
                value: selected.addressFormatTemplate,
                fullWidth: true,
              },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}

export function CountriesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<CountryDto | null>(null)
  const keyword = useDebouncedValue(search, 250)

  const query = useCountriesQuery({
    pageNumber: page,
    keyword,
    isActive: parseActiveFilter(status),
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <AdminSearchInput
          value={search}
          placeholder={_adminOrgT("adminConsole.text.k3b2014a076", {
            defaultValue: "Search countries by code or name…",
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
        errorTitle={_adminOrgT("adminUi.masterData.geography.countries.errors.loadTitle")}
        errorDescription={_adminOrgT(
          "adminUi.masterData.geography.countries.errors.loadDescription"
        )}
        onRetry={() => void query.refetch()}
        emptyIcon={<GlobeIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.kce5758956c", {
          defaultValue: "No countries found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.kc8eef0aec0", {
          defaultValue: "Try adjusting your search or seed default master data.",
        })}
        mobileContent={query.items.map((item) => (
          <button
            key={item.alpha2Code}
            type="button"
            onClick={() => setSelected(item)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <MasterDataFlag kind="country" code={item.alpha2Code} />
                <span className="font-mono text-xs font-semibold">{item.alpha2Code}</span>
                <span className="truncate text-sm font-medium">{item.name}</span>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {item.internationalName}
                {item.phoneDialCode ? ` · ${item.phoneDialCode}` : ""}
              </p>
            </div>
            <Badge variant={item.isActive ? "default" : "secondary"}>
              {item.isActive
                ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
            </Badge>
          </button>
        ))}
        desktopContent={<CountriesTable items={query.items} onSelect={setSelected} />}
      />

      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.geography.countries.paginationLabel")}
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <CountryDetailPanel selected={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
