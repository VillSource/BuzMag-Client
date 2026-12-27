import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import { MasterDataStatusBadges } from "@/components/admin-console/master-data/shared/master-data-detail-grid"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function SequenceRulesMobileList({
  items,
  onSelect,
}: Readonly<{
  items: NumberSequenceRuleDto[]
  onSelect: (item: NumberSequenceRuleDto) => void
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
            <p className="truncate font-mono text-xs text-muted-foreground">
              {item.formatTemplate}
            </p>
          </div>
          <MasterDataStatusBadges
            isActive={item.isActive}
            isDefault={item.isDefaultForDocumentType}
          />
        </button>
      ))}
    </>
  )
}

export function SequenceRulesTable({
  items,
  onSelect,
}: Readonly<{
  items: NumberSequenceRuleDto[]
  onSelect: (item: NumberSequenceRuleDto) => void
}>) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Code</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Document Type</TableHead>
          <TableHead>Template</TableHead>
          <TableHead>Reset</TableHead>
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
            <TableCell className="pl-6 font-mono font-medium">{item.code}</TableCell>
            <TableCell>
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-muted-foreground">{item.internationalName}</div>
            </TableCell>
            <TableCell className="font-mono text-xs">{item.documentTypeCode}</TableCell>
            <TableCell className="font-mono text-xs">{item.formatTemplate}</TableCell>
            <TableCell>
              <Badge variant="outline">{item.resetPolicy}</Badge>
            </TableCell>
            <TableCell className="pr-6 text-right">
              <div className="flex justify-end">
                <MasterDataStatusBadges
                  isActive={item.isActive}
                  isDefault={item.isDefaultForDocumentType}
                />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
