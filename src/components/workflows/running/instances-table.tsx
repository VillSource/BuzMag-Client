import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { InstanceTableRow } from "@/components/workflows/running/instances-table-parts"

export interface InstancesTableProps {
  items: WorkflowInstanceSummary[]
  definitionNameById: Map<string, string>
  selectedIds: Set<string>
  onToggleSelect: (id: string) => void
  onToggleSelectAll: () => void
  onPreviewRow: (item: WorkflowInstanceSummary) => void
  onInspectExecution: (instanceId: string) => void
  onCancel: (instanceId: string) => void
  onExport: (instanceId: string) => void
  onDelete: (item: WorkflowInstanceSummary) => void
}

function resolveInstanceTitle(
  item: WorkflowInstanceSummary,
  definitionNameById: Map<string, string>,
  fallbackTitle: string
): string {
  if (item.name) return item.name
  const mapped = item.definitionId ? definitionNameById.get(item.definitionId) : undefined
  return mapped || item.definitionId || fallbackTitle
}

export function InstancesTable(props: Readonly<InstancesTableProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const rowIds = props.items.map((i) => i.id).filter(Boolean) as string[]
  const allSelected = rowIds.length > 0 && rowIds.every((id) => props.selectedIds.has(id))

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              checked={allSelected}
              onCheckedChange={props.onToggleSelectAll}
              aria-label={workflowT("workflows.text.select_all_instances", {
                defaultValue: "Select all instances",
              })}
            />
          </TableHead>
          <TableHead>
            {workflowT("workflows.text.instance_workflow", { defaultValue: "Instance / Workflow" })}
          </TableHead>
          <TableHead>{workflowT("workflows.text.status", { defaultValue: "Status" })}</TableHead>
          <TableHead>
            {workflowT("workflows.text.incidents", { defaultValue: "Incidents" })}
          </TableHead>
          <TableHead>{workflowT("workflows.text.started", { defaultValue: "Started" })}</TableHead>
          <TableHead>
            {workflowT("workflows.text.duration_2", { defaultValue: "Duration" })}
          </TableHead>
          <TableHead className="text-right">
            {workflowT("workflows.text.actions", { defaultValue: "Actions" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.items.map((item) => {
          const id = item.id ?? ""
          return (
            <InstanceTableRow
              key={id}
              item={item}
              defTitle={resolveInstanceTitle(
                item,
                props.definitionNameById,
                workflowT("workflowsUi.running.defaultRunTitle")
              )}
              checked={props.selectedIds.has(id)}
              onToggleSelect={props.onToggleSelect}
              onPreviewRow={props.onPreviewRow}
              onInspectExecution={props.onInspectExecution}
              onCancel={props.onCancel}
              onExport={props.onExport}
              onDelete={props.onDelete}
            />
          )
        })}
      </TableBody>
    </Table>
  )
}
