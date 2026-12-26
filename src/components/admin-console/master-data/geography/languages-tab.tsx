import * as React from "react"
import { LanguagesIcon } from "lucide-react"
import type { LanguageDto } from "@/api/generated/types/LanguageDto"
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
import { useLanguagesQuery } from "@/hooks/use-master-data-geography"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function LanguagesTable({
  items,
  onSelect,
}: Readonly<{
  items: LanguageDto[]
  onSelect: (item: LanguageDto) => void
}>) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-24 pl-6">Code</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Native Name</TableHead>
          <TableHead>Direction</TableHead>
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
                <MasterDataFlag kind="language" code={item.code} />
                {item.code}
              </span>
            </TableCell>
            <TableCell>
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">
                {item.internationalName}
              </div>
            </TableCell>
            <TableCell className="text-sm">{item.nativeName ?? "—"}</TableCell>
            <TableCell>
              <Badge variant="outline">
                {item.isRightToLeft ? "RTL" : "LTR"}
              </Badge>
            </TableCell>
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

function LanguageDetailPanel({
  selected,
  onClose,
}: Readonly<{
  selected: LanguageDto | null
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
            <MasterDataFlag kind="language" code={selected.code} className="h-4 w-6" />
            <MasterDataStatusBadges
              isActive={selected.isActive}
              isSystemSeeded={selected.isSystemSeeded}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "ISO 639-1 Code", value: selected.code, mono: true },
              { label: "Native Name", value: selected.nativeName },
              { label: "ISO 639-2/B", value: selected.part2BCode, mono: true },
              { label: "ISO 639-2/T", value: selected.part2TCode, mono: true },
              {
                label: "Text Direction",
                value: selected.isRightToLeft
                  ? "Right-to-Left (RTL)"
                  : "Left-to-Right (LTR)",
              },
              { label: "Sort Order", value: String(selected.sortOrder) },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}

export function LanguagesTab() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<LanguageDto | null>(null)
  const keyword = useDebouncedValue(search, 250)

  const query = useLanguagesQuery({
    pageNumber: page,
    keyword,
    isActive: parseActiveFilter(status),
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <AdminSearchInput
          value={search}
          placeholder="Search languages…"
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
        errorTitle="Failed to load languages"
        errorDescription="Could not fetch ISO languages."
        onRetry={() => void query.refetch()}
        emptyIcon={<LanguagesIcon />}
        emptyTitle="No languages found"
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
                <MasterDataFlag kind="language" code={item.code} />
                <span className="font-mono text-xs font-semibold">
                  {item.code}
                </span>
                <span className="truncate text-sm font-medium">{item.name}</span>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {item.nativeName ?? item.internationalName}
              </p>
            </div>
            <Badge variant={item.isActive ? "default" : "secondary"}>
              {item.isActive ? "Active" : "Inactive"}
            </Badge>
          </button>
        ))}
        desktopContent={
          <LanguagesTable items={query.items} onSelect={setSelected} />
        }
      />

      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="languages"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <LanguageDetailPanel
        selected={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
