import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { DelegationTypeResponse } from "@/api/generated/types/DelegationTypeResponse"
import type { DocumentTypeDto } from "@/api/generated/types/DocumentTypeDto"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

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
