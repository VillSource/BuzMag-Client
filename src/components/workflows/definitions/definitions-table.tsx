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
        Studio
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Workflow actions"
            />
          }
        >
          <MoreHorizontalIcon className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => onRunTest(item)}>
            <PlayIcon className="size-4 text-emerald-600" />
            Run
          </DropdownMenuItem>
          {!item.isReadonly &&
            (item.isPublished ? (
              <DropdownMenuItem onClick={() => onRetract(defId)}>
                <UndoDotIcon className="size-4" />
                Unpublish
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onPublish(defId)}>
                <RocketIcon className="size-4" />
                Publish
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem onClick={() => onExport(item)}>
            <DownloadIcon className="size-4" />
            Export JSON
          </DropdownMenuItem>
          {!item.isReadonly && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onDelete(item)}
              >
                <Trash2Icon className="size-4" />
                Delete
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
  const selectableIds = items
    .filter((i) => !i.isReadonly && Boolean(i.definitionId))
    .map((i) => i.definitionId as string)
  const allSelected =
    selectableIds.length > 0 &&
    selectableIds.every((id) => selectedIds.has(id))

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              checked={allSelected}
              onCheckedChange={onToggleSelectAll}
              aria-label="Select all workflows"
            />
          </TableHead>
          <TableHead>Workflow</TableHead>
          <TableHead>Version</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Updated</TableHead>
          <TableHead className="text-right">Actions</TableHead>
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
                  {item.name || "Untitled Workflow"}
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
