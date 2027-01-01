import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DefinitionTableRow } from "@/components/workflows/definitions/definitions-table-parts"

export interface DefinitionsTableProps {
  items: LinkedWorkflowDefinitionSummary[]
  selectedIds: Set<string>
  onToggleSelect: (definitionId: string) => void
  onToggleSelectAll: () => void
  onPreviewRow: (item: LinkedWorkflowDefinitionSummary) => void
  onOpenStudio: (definitionId: string) => void
  onClone: (item: LinkedWorkflowDefinitionSummary) => void
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
  onPublish: (definitionId: string) => void
  onRetract: (definitionId: string) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
  onDelete: (item: LinkedWorkflowDefinitionSummary) => void
}

export function DefinitionsTable({
  items,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onPreviewRow,
  onOpenStudio,
  onClone,
  onRunTest,
  onPublish,
  onRetract,
  onExport,
  onDelete,
}: Readonly<DefinitionsTableProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const selectableIds = items
    .filter((i) => !i.isReadonly && Boolean(i.definitionId))
    .map((i) => i.definitionId as string)
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.has(id))

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              checked={allSelected}
              onCheckedChange={onToggleSelectAll}
              aria-label={workflowT("workflows.text.select_all_workflows", {
                defaultValue: "Select all workflows",
              })}
            />
          </TableHead>
          <TableHead>
            {workflowT("workflows.text.workflow", { defaultValue: "Workflow" })}
          </TableHead>
          <TableHead>{workflowT("workflows.text.version", { defaultValue: "Version" })}</TableHead>
          <TableHead>{workflowT("workflows.text.status", { defaultValue: "Status" })}</TableHead>
          <TableHead>{workflowT("workflows.text.updated", { defaultValue: "Updated" })}</TableHead>
          <TableHead className="text-right">
            {workflowT("workflows.text.actions", { defaultValue: "Actions" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const defId = item.definitionId ?? item.id ?? ""
          return (
            <DefinitionTableRow
              key={item.id ?? defId}
              item={item}
              checked={selectedIds.has(defId)}
              onToggleSelect={onToggleSelect}
              onPreviewRow={onPreviewRow}
              onOpenStudio={onOpenStudio}
              onClone={onClone}
              onRunTest={onRunTest}
              onPublish={onPublish}
              onRetract={onRetract}
              onExport={onExport}
              onDelete={onDelete}
            />
          )
        })}
      </TableBody>
    </Table>
  )
}
