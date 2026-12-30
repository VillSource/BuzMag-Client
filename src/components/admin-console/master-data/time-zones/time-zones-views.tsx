import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { TimeZoneDto } from "@/api/generated/types/TimeZoneDto"
import {
  MasterDataDetailGrid,
  MasterDataStatusBadges,
} from "@/components/admin-console/master-data/shared/master-data-detail-grid"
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

function formatAbbreviations(item: TimeZoneDto): string {
  const std = item.standardAbbreviation?.trim()
  const dst = item.daylightAbbreviation?.trim()
  if (std && dst && std !== dst) {
    return `${std} / ${dst}`
  }
  return std || dst || "—"
}

export function TimeZonesTable({
  items,
  onSelect,
}: Readonly<{
  items: TimeZoneDto[]
  onSelect: (item: TimeZoneDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("adminConsole.text.kf437d287eb", { defaultValue: "IANA Code" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k709a23220f", { defaultValue: "Name" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kd523ebbd10", { defaultValue: "Country" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.kb63fc20497", { defaultValue: "UTC Offset" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k33a783add3", { defaultValue: "Abbr." })}
          </TableHead>
          <TableHead>
            {_adminOrgT("adminConsole.text.k724976782a", { defaultValue: "DST" })}
          </TableHead>
          <TableHead className="pr-6 text-right">
            {_adminOrgT("adminConsole.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.code} className="cursor-pointer" onClick={() => onSelect(item)}>
            <TableCell className="pl-6 font-mono text-xs font-medium">{item.code}</TableCell>
            <TableCell>
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">{item.internationalName}</div>
            </TableCell>
            <TableCell className="font-mono text-xs">
              {item.countryCode ? (
                <span className="inline-flex items-center gap-1.5">
                  <MasterDataFlag kind="country" code={item.countryCode} />
                  {item.countryCode}
                </span>
              ) : (
                "—"
              )}
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="font-mono text-xs">
                {item.utcOffsetLabel}
              </Badge>
            </TableCell>
            <TableCell className="font-mono text-xs text-muted-foreground">
              {formatAbbreviations(item)}
            </TableCell>
            <TableCell>
              <Badge variant={item.supportsDaylightSaving ? "secondary" : "outline"}>
                {item.supportsDaylightSaving
                  ? _adminOrgT("adminConsole.text.k724976782a", { defaultValue: "DST" })
                  : _adminOrgT("adminUi.masterData.timeZones.values.fixed")}
              </Badge>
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

export function TimeZoneMobileList({
  items,
  onSelect,
}: Readonly<{
  items: TimeZoneDto[]
  onSelect: (item: TimeZoneDto) => void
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
              {item.countryCode && <MasterDataFlag kind="country" code={item.countryCode} />}
              <span className="truncate font-mono text-xs font-semibold">{item.code}</span>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {item.name} · {item.utcOffsetLabel}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Badge variant={item.supportsDaylightSaving ? "secondary" : "outline"}>
              {item.supportsDaylightSaving
                ? _adminOrgT("adminConsole.text.k724976782a", { defaultValue: "DST" })
                : _adminOrgT("adminUi.masterData.timeZones.values.fixed")}
            </Badge>
            <Badge variant={item.isActive ? "default" : "secondary"}>
              {item.isActive
                ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
                : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
            </Badge>
          </div>
        </button>
      ))}
    </>
  )
}

export function TimeZoneDetailPanel({
  selected,
  onClose,
}: Readonly<{
  selected: TimeZoneDto | null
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
      title={selected ? selected.code : ""}
      description={selected?.name}
    >
      {selected && (
        <div className="flex flex-col gap-4 overflow-y-auto p-4">
          <div className="flex flex-wrap items-center gap-2">
            {selected.countryCode && (
              <MasterDataFlag kind="country" code={selected.countryCode} className="h-4 w-6" />
            )}
            <Badge variant="outline" className="font-mono text-xs">
              {selected.utcOffsetLabel}
            </Badge>
            <MasterDataStatusBadges
              isActive={selected.isActive}
              isSystemSeeded={selected.isSystemSeeded}
            />
          </div>
          <MasterDataDetailGrid
            fields={[
              { label: "IANA Code", value: selected.code, mono: true },
              { label: "Windows ID", value: selected.windowsId, mono: true },
              { label: "Name", value: selected.name },
              {
                label: "International Name",
                value: selected.internationalName,
              },
              { label: "Country Code", value: selected.countryCode, mono: true },
              {
                label: "UTC Offset Label",
                value: selected.utcOffsetLabel,
                mono: true,
              },
              {
                label: "Base Offset (Minutes)",
                value: String(selected.baseUtcOffsetMinutes),
                mono: true,
              },
              {
                label: "Daylight Saving",
                value: selected.supportsDaylightSaving
                  ? _adminOrgT("adminConsole.values.supported")
                  : _adminOrgT("adminConsole.values.noDst"),
              },
              {
                label: "Standard Abbreviation",
                value: selected.standardAbbreviation,
                mono: true,
              },
              {
                label: "Daylight Abbreviation",
                value: selected.daylightAbbreviation,
                mono: true,
              },
              { label: "Sort Order", value: String(selected.sortOrder) },
            ]}
          />
        </div>
      )}
    </AdminResponsivePanel>
  )
}
