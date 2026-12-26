import {
  ActivityIcon,
  AlertTriangleIcon,
  BanIcon,
  DownloadIcon,
  MoreHorizontalIcon,
  Trash2Icon,
} from "lucide-react"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { InstanceStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { toSafeNumber } from "@/lib/workflows/elsa-api-parsers"
import {
  computeInstanceDurationMs,
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"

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
  definitionNameById: Map<string, string>
): string {
  if (item.name) return item.name
  const mapped = item.definitionId
    ? definitionNameById.get(item.definitionId)
    : undefined
  return mapped || item.definitionId || "Workflow Run"
}

function InstanceRowActions({
  item,
  id,
  onInspectExecution,
  onCancel,
  onExport,
  onDelete,
}: Readonly<{
  item: WorkflowInstanceSummary
  id: string
  onInspectExecution: (instanceId: string) => void
  onCancel: (instanceId: string) => void
  onExport: (instanceId: string) => void
  onDelete: (item: WorkflowInstanceSummary) => void
}>) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 text-xs"
        onClick={() => onInspectExecution(id)}
      >
        <ActivityIcon className="size-3.5" />
        Steps
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Instance actions"
            />
          }
        >
          <MoreHorizontalIcon className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          {item.status === "Running" && (
            <DropdownMenuItem onClick={() => onCancel(id)}>
              <BanIcon className="size-4" />
              Cancel Run
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => onExport(id)}>
            <DownloadIcon className="size-4" />
            Export JSON
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDelete(item)}
          >
            <Trash2Icon className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function InstanceTableRow({
  item,
  defTitle,
  checked,
  onToggleSelect,
  onPreviewRow,
  onInspectExecution,
  onCancel,
  onExport,
  onDelete,
}: Readonly<{
  item: WorkflowInstanceSummary
  defTitle: string
  checked: boolean
  onToggleSelect: (id: string) => void
  onPreviewRow: (item: WorkflowInstanceSummary) => void
  onInspectExecution: (instanceId: string) => void
  onCancel: (instanceId: string) => void
  onExport: (instanceId: string) => void
  onDelete: (item: WorkflowInstanceSummary) => void
}>) {
  const id = item.id ?? ""
  const incidents = toSafeNumber(item.incidentCount, 0)
  const duration = computeInstanceDurationMs(item.createdAt, item.finishedAt)
  const corrText = item.correlationId ? ` · corr:${item.correlationId}` : ""

  return (
    <TableRow className="cursor-pointer" onClick={() => onPreviewRow(item)}>
      <TableCell onClick={(e) => e.stopPropagation()}>
        <Checkbox checked={checked} onCheckedChange={() => onToggleSelect(id)} />
      </TableCell>
      <TableCell className="min-w-0 max-w-[260px] lg:max-w-xs">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 truncate font-medium">{defTitle}</span>
          <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
            v{item.version ?? 1}
          </Badge>
        </div>
        <div className="truncate font-mono text-[11px] text-muted-foreground">
          #{id.slice(0, 12)}
          {corrText}
        </div>
      </TableCell>
      <TableCell>
        <InstanceStatusBadge status={item.status} subStatus={item.subStatus} />
      </TableCell>
      <TableCell>
        {incidents > 0 ? (
          <Badge
            variant="outline"
            className="gap-1 border-destructive/40 bg-destructive/10 text-xs text-destructive"
          >
            <AlertTriangleIcon className="size-3" />
            {incidents}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">0</span>
        )}
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {formatRelativeTimestamp(item.createdAt)}
      </TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">
        {formatDurationMs(duration)}
      </TableCell>
      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
        <InstanceRowActions
          item={item}
          id={id}
          onInspectExecution={onInspectExecution}
          onCancel={onCancel}
          onExport={onExport}
          onDelete={onDelete}
        />
      </TableCell>
    </TableRow>
  )
}

export function InstancesTable(props: Readonly<InstancesTableProps>) {
  const rowIds = props.items.map((i) => i.id).filter(Boolean) as string[]
  const allSelected =
    rowIds.length > 0 && rowIds.every((id) => props.selectedIds.has(id))

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              checked={allSelected}
              onCheckedChange={props.onToggleSelectAll}
              aria-label="Select all instances"
            />
          </TableHead>
          <TableHead>Instance / Workflow</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Incidents</TableHead>
          <TableHead>Started</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.items.map((item) => {
          const id = item.id ?? ""
          return (
            <InstanceTableRow
              key={id}
              item={item}
              defTitle={resolveInstanceTitle(item, props.definitionNameById)}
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
