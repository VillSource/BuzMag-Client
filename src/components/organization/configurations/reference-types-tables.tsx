import type { DelegationTypeResponse } from "@/api/generated/types/DelegationTypeResponse"
import type { DocumentTypeDto } from "@/api/generated/types/DocumentTypeDto"
import type { JobLevelCategoryResponse } from "@/api/generated/types/JobLevelCategoryResponse"
import type { CostCenterFunctionTypeItem } from "@/hooks/use-org-lookups"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toSafeNumber } from "@/lib/organization/org-api-parsers"

export function FunctionTypesTable({
  items,
}: Readonly<{
  items: CostCenterFunctionTypeItem[]
}>) {
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Key</TableHead>
              <TableHead>Display Name</TableHead>
              <TableHead>Financial Statement Line</TableHead>
              <TableHead>Direct Operating</TableHead>
              <TableHead className="pr-6">Period-End Allocation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.key}>
                <TableCell className="pl-6 font-mono text-xs text-muted-foreground">
                  {item.key}
                </TableCell>
                <TableCell className="font-medium">{item.displayName}</TableCell>
                <TableCell className="text-muted-foreground">
                  {item.financialStatementLine}
                </TableCell>
                <TableCell>
                  <Badge variant={item.isDirectOperatingCost ? "secondary" : "outline"}>
                    {item.isDirectOperatingCost ? "Direct" : "Indirect"}
                  </Badge>
                </TableCell>
                <TableCell className="pr-6">
                  <Badge variant={item.requiresPeriodEndAllocation ? "secondary" : "outline"}>
                    {item.requiresPeriodEndAllocation ? "Required" : "Not required"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="divide-y md:hidden">
        {items.map((item) => (
          <div key={item.key} className="flex flex-col gap-1.5 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{item.displayName}</span>
              <span className="font-mono text-xs text-muted-foreground">{item.key}</span>
            </div>
            <p className="text-xs text-muted-foreground">{item.financialStatementLine}</p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              <Badge variant={item.isDirectOperatingCost ? "secondary" : "outline"}>
                {item.isDirectOperatingCost ? "Direct operating" : "Indirect"}
              </Badge>
              <Badge variant={item.requiresPeriodEndAllocation ? "secondary" : "outline"}>
                {item.requiresPeriodEndAllocation ? "Period-end allocation" : "No allocation"}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

export function JobLevelCategoriesTable({
  items,
}: Readonly<{
  items: JobLevelCategoryResponse[]
}>) {
  const sorted = items.toSorted(
    (a, b) => toSafeNumber(a.sortOrder) - toSafeNumber(b.sortOrder)
  )
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-28 pl-6">Sort Order</TableHead>
              <TableHead>Key</TableHead>
              <TableHead className="pr-6">Display Name</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((item) => (
              <TableRow key={item.key}>
                <TableCell className="pl-6">
                  <Badge variant="outline">{toSafeNumber(item.sortOrder)}</Badge>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {item.key}
                </TableCell>
                <TableCell className="pr-6 font-medium">{item.displayName}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="divide-y md:hidden">
        {sorted.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{item.displayName}</p>
              <p className="font-mono text-xs text-muted-foreground">{item.key}</p>
            </div>
            <Badge variant="outline">#{toSafeNumber(item.sortOrder)}</Badge>
          </div>
        ))}
      </div>
    </>
  )
}

export function DocumentTypesTable({ items }: Readonly<{ items: DocumentTypeDto[] }>) {
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Module</TableHead>
              <TableHead className="pr-6">Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={`${item.moduleName}-${item.code}`}>
                <TableCell className="pl-6 font-mono text-xs text-muted-foreground">
                  {item.code}
                </TableCell>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{item.moduleName}</Badge>
                </TableCell>
                <TableCell className="pr-6 text-muted-foreground">
                  {item.description || "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="divide-y md:hidden">
        {items.map((item) => (
          <div key={`${item.moduleName}-${item.code}`} className="flex flex-col gap-1 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{item.name}</span>
              <Badge variant="secondary">{item.moduleName}</Badge>
            </div>
            <span className="font-mono text-xs text-muted-foreground">{item.code}</span>
            {item.description && (
              <p className="text-xs text-muted-foreground">{item.description}</p>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

export function DelegationTypesTable({
  items,
}: Readonly<{
  items: DelegationTypeResponse[]
}>) {
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Key</TableHead>
              <TableHead>Display Name</TableHead>
              <TableHead className="pr-6">Document Scope</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.key}>
                <TableCell className="pl-6 font-mono text-xs text-muted-foreground">
                  {item.key}
                </TableCell>
                <TableCell className="font-medium">{item.displayName}</TableCell>
                <TableCell className="pr-6">
                  <Badge variant={item.requiresDocScope ? "secondary" : "outline"}>
                    {item.requiresDocScope ? "Document-scoped" : "General authority"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="divide-y md:hidden">
        {items.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{item.displayName}</p>
              <p className="font-mono text-xs text-muted-foreground">{item.key}</p>
            </div>
            <Badge variant={item.requiresDocScope ? "secondary" : "outline"}>
              {item.requiresDocScope ? "Doc-scoped" : "General"}
            </Badge>
          </div>
        ))}
      </div>
    </>
  )
}
