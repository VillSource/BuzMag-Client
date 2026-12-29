import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">
                {_adminOrgT("organization.text.kc67dd20ee8", { defaultValue: "Key" })}
              </TableHead>
              <TableHead>
                {_adminOrgT("organization.text.k8d6b34815b", { defaultValue: "Display Name" })}
              </TableHead>
              <TableHead>
                {_adminOrgT("organization.text.k98da54d57e", {
                  defaultValue: "Financial Statement Line",
                })}
              </TableHead>
              <TableHead>
                {_adminOrgT("organization.text.kbf7cd31d37", { defaultValue: "Direct Operating" })}
              </TableHead>
              <TableHead className="pr-6">
                {_adminOrgT("organization.text.ke2c526ae0f", {
                  defaultValue: "Period-End Allocation",
                })}
              </TableHead>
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
                    {item.isDirectOperatingCost
                      ? _adminOrgT("organization.text.kbc81524a55", { defaultValue: "Direct" })
                      : _adminOrgT("organization.text.k8cbe1b6160", { defaultValue: "Indirect" })}
                  </Badge>
                </TableCell>
                <TableCell className="pr-6">
                  <Badge variant={item.requiresPeriodEndAllocation ? "secondary" : "outline"}>
                    {item.requiresPeriodEndAllocation
                      ? _adminOrgT("organization.text.keed6bfb410", { defaultValue: "Required" })
                      : _adminOrgT("organization.text.k45240f7ab7", {
                          defaultValue: "Not required",
                        })}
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
                {item.isDirectOperatingCost
                  ? _adminOrgT("organization.text.k0e8efce54a", {
                      defaultValue: "Direct operating",
                    })
                  : _adminOrgT("organization.text.k8cbe1b6160", { defaultValue: "Indirect" })}
              </Badge>
              <Badge variant={item.requiresPeriodEndAllocation ? "secondary" : "outline"}>
                {item.requiresPeriodEndAllocation
                  ? _adminOrgT("organization.text.kcd4de0b860", {
                      defaultValue: "Period-end allocation",
                    })
                  : _adminOrgT("organization.text.k2c1d989087", { defaultValue: "No allocation" })}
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const sorted = items.toSorted((a, b) => toSafeNumber(a.sortOrder) - toSafeNumber(b.sortOrder))
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-28 pl-6">
                {_adminOrgT("organization.text.k5b5417c8f8", { defaultValue: "Sort Order" })}
              </TableHead>
              <TableHead>
                {_adminOrgT("organization.text.kc67dd20ee8", { defaultValue: "Key" })}
              </TableHead>
              <TableHead className="pr-6">
                {_adminOrgT("organization.text.k8d6b34815b", { defaultValue: "Display Name" })}
              </TableHead>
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">
                {_adminOrgT("organization.text.kadac69379a", { defaultValue: "Code" })}
              </TableHead>
              <TableHead>
                {_adminOrgT("organization.text.k709a23220f", { defaultValue: "Name" })}
              </TableHead>
              <TableHead>
                {_adminOrgT("organization.text.kb8ff028929", { defaultValue: "Module" })}
              </TableHead>
              <TableHead className="pr-6">
                {_adminOrgT("organization.text.k55f8ebc805", { defaultValue: "Description" })}
              </TableHead>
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">
                {_adminOrgT("organization.text.kc67dd20ee8", { defaultValue: "Key" })}
              </TableHead>
              <TableHead>
                {_adminOrgT("organization.text.k8d6b34815b", { defaultValue: "Display Name" })}
              </TableHead>
              <TableHead className="pr-6">
                {_adminOrgT("organization.text.k7e3d5f62a3", { defaultValue: "Document Scope" })}
              </TableHead>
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
                    {item.requiresDocScope
                      ? _adminOrgT("organization.text.kcbcc454793", {
                          defaultValue: "Document-scoped",
                        })
                      : _adminOrgT("organization.text.k0fe8e5a394", {
                          defaultValue: "General authority",
                        })}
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
              {item.requiresDocScope
                ? _adminOrgT("organization.text.k6cb046540b", { defaultValue: "Doc-scoped" })
                : _adminOrgT("organization.text.k9239ee2cda", { defaultValue: "General" })}
            </Badge>
          </div>
        ))}
      </div>
    </>
  )
}
