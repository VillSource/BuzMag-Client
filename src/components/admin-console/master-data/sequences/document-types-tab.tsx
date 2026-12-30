import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { FileTextIcon } from "lucide-react"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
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
import { useMasterDataDocumentTypesQuery } from "@/hooks/use-master-data-sequences"

export function DocumentTypesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [search, setSearch] = React.useState("")
  const keyword = useDebouncedValue(search, 250)
  const query = useMasterDataDocumentTypesQuery({ keyword })
  const items = query.data ?? []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
        <AdminSearchInput
          value={search}
          placeholder={_adminOrgT("adminConsole.text.k6b6ed9b4b6", {
            defaultValue: "Search registered document types…",
          })}
          onChange={setSearch}
        />
      </div>

      <MasterDataListViewport
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={items.length === 0}
        errorTitle={_adminOrgT("adminUi.masterData.sequences.documentTypes.errors.loadTitle")}
        errorDescription={_adminOrgT(
          "adminUi.masterData.sequences.documentTypes.errors.loadDescription"
        )}
        onRetry={() => void query.refetch()}
        emptyIcon={<FileTextIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k51f9e21e6e", {
          defaultValue: "No document types found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k64494a817a", {
          defaultValue: "No document types matched your search.",
        })}
        mobileContent={items.map((item) => (
          <div key={item.code} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold">{item.code}</span>
                <span className="truncate text-sm font-medium">{item.name}</span>
              </div>
              {item.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
              )}
            </div>
            <Badge variant="outline">{item.moduleName}</Badge>
          </div>
        ))}
        desktopContent={
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">
                  {_adminOrgT("adminConsole.text.kadac69379a", { defaultValue: "Code" })}
                </TableHead>
                <TableHead>
                  {_adminOrgT("adminConsole.text.k709a23220f", { defaultValue: "Name" })}
                </TableHead>
                <TableHead>
                  {_adminOrgT("adminConsole.text.kb8ff028929", { defaultValue: "Module" })}
                </TableHead>
                <TableHead className="pr-6">
                  {_adminOrgT("adminConsole.text.k55f8ebc805", { defaultValue: "Description" })}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.code}>
                  <TableCell className="pl-6 font-mono font-medium">{item.code}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{item.moduleName}</Badge>
                  </TableCell>
                  <TableCell className="pr-6 text-xs text-muted-foreground">
                    {item.description ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
      />
    </div>
  )
}
