import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  DownloadIcon,
  MoreHorizontalIcon,
  PencilRulerIcon,
  PlayIcon,
  RocketIcon,
  Trash2Icon,
  UndoDotIcon,
} from "lucide-react"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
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
import { DefinitionPublishBadge } from "@/components/workflows/shared/workflow-status-badges"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"

export interface DefinitionsTableProps {
  items: LinkedWorkflowDefinitionSummary[]
  selectedIds: Set<string>
  onToggleSelect: (definitionId: string) => void
  onToggleSelectAll: () => void
  onPreviewRow: (item: LinkedWorkflowDefinitionSummary) => void
  onOpenStudio: (definitionId: string) => void
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
  onPublish: (definitionId: string) => void
  onRetract: (definitionId: string) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
  onDelete: (item: LinkedWorkflowDefinitionSummary) => void
}

function DefinitionRowActions({
  item,
  defId,
  onOpenStudio,
  onRunTest,
  onPublish,
  onRetract,
  onExport,
  onDelete,
}: Readonly<{
  item: LinkedWorkflowDefinitionSummary
  defId: string
  onOpenStudio: (definitionId: string) => void
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
  onPublish: (definitionId: string) => void
  onRetract: (definitionId: string) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
  onDelete: (item: LinkedWorkflowDefinitionSummary) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 text-xs"
        onClick={() => onOpenStudio(defId)}
      >
        <PencilRulerIcon className="size-3.5" />
        {workflowT("workflows.text.studio", { defaultValue: "Studio" })}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={workflowT("workflows.text.workflow_actions", {
                defaultValue: "Workflow actions",
              })}
            />
          }
        >
          <MoreHorizontalIcon className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => onRunTest(item)}>
            <PlayIcon className="size-4 text-emerald-600" />
            {workflowT("workflows.text.run", { defaultValue: "Run" })}
          </DropdownMenuItem>
          {!item.isReadonly &&
            (item.isPublished ? (
              <DropdownMenuItem onClick={() => onRetract(defId)}>
                <UndoDotIcon className="size-4" />
                {workflowT("workflows.text.unpublish", { defaultValue: "Unpublish" })}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onPublish(defId)}>
                <RocketIcon className="size-4" />
                {workflowT("workflows.text.publish", { defaultValue: "Publish" })}
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem onClick={() => onExport(item)}>
            <DownloadIcon className="size-4" />
            {workflowT("workflows.text.export_json", { defaultValue: "Export JSON" })}
          </DropdownMenuItem>
          {!item.isReadonly && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => onDelete(item)}>
                <Trash2Icon className="size-4" />
                {workflowT("workflows.text.delete", { defaultValue: "Delete" })}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function isInteractiveRowTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest('button, [role="menuitem"], [data-slot="checkbox"], input, label'))
  )
}

export function DefinitionsTable({
  items,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onPreviewRow,
  onOpenStudio,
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
          const checked = selectedIds.has(defId)
          return (
            <TableRow
              key={item.id ?? defId}
              className="cursor-pointer"
              onClick={(e) => {
                if (!isInteractiveRowTarget(e.target)) onPreviewRow(item)
              }}
            >
              <TableCell onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={checked}
                  disabled={item.isReadonly || !defId}
                  onCheckedChange={() => onToggleSelect(defId)}
                />
              </TableCell>
              <TableCell className="min-w-0 max-w-[260px] lg:max-w-md">
                <div className="truncate font-medium">
                  {item.name || workflowT("workflows.text.resume_b22ae037d3")}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {item.description || defId}
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="secondary" className="font-mono text-xs">
                  v{item.version ?? 1}
                </Badge>
              </TableCell>
              <TableCell>
                <DefinitionPublishBadge
                  isPublished={item.isPublished}
                  isReadonly={item.isReadonly}
                />
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatRelativeTimestamp(item.createdAt)}
              </TableCell>
              <TableCell className="text-right">
                <DefinitionRowActions
                  item={item}
                  defId={defId}
                  onOpenStudio={onOpenStudio}
                  onRunTest={onRunTest}
                  onPublish={onPublish}
                  onRetract={onRetract}
                  onExport={onExport}
                  onDelete={onDelete}
                />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
