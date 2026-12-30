import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { BanIcon, RefreshCwIcon, SearchIcon, Trash2Icon } from "lucide-react"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { WorkflowInstanceListFilters } from "@/lib/workflows/workflow-types"

export interface InstancesToolbarProps {
  filters: WorkflowInstanceListFilters
  definitions: LinkedWorkflowDefinitionSummary[]
  selectedCount: number
  isFetching?: boolean
  isMutating?: boolean
  onChangeFilters: (patch: Partial<WorkflowInstanceListFilters>) => void
  onRefresh: () => void
  onBulkCancel: () => void
  onBulkDelete: () => void
}

type QuickStatusPreset = "all" | "running" | "finished" | "faulted" | "suspended" | "cancelled"

function resolvePresetKey(filters: WorkflowInstanceListFilters): QuickStatusPreset {
  if (filters.subStatus === "Faulted") return "faulted"
  if (filters.subStatus === "Suspended") return "suspended"
  if (filters.subStatus === "Cancelled") return "cancelled"
  if (filters.status === "Running") return "running"
  if (filters.subStatus === "Finished") return "finished"
  return "all"
}

const PRESET_FILTER_PATCHES: Record<QuickStatusPreset, Partial<WorkflowInstanceListFilters>> = {
  all: { status: "all", subStatus: "all", page: 1 },
  running: { status: "Running", subStatus: "all", page: 1 },
  finished: { status: "Finished", subStatus: "Finished", page: 1 },
  faulted: { status: "all", subStatus: "Faulted", page: 1 },
  suspended: { status: "Running", subStatus: "Suspended", page: 1 },
  cancelled: { status: "Finished", subStatus: "Cancelled", page: 1 },
}

function InstancesBulkActions({
  selectedCount,
  isMutating,
  onBulkCancel,
  onBulkDelete,
}: Readonly<{
  selectedCount: number
  isMutating?: boolean
  onBulkCancel: () => void
  onBulkDelete: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (selectedCount === 0) return null
  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card px-1.5 py-0.5">
      <span className="px-1 text-xs font-medium">
        {selectedCount} {workflowT("workflows.text.selected", { defaultValue: "selected" })}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-7 text-xs"
        disabled={isMutating}
        onClick={onBulkCancel}
      >
        <BanIcon className="size-3.5" />
        {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-7 text-xs text-destructive"
        disabled={isMutating}
        onClick={onBulkDelete}
      >
        <Trash2Icon className="size-3.5" />
      </Button>
    </div>
  )
}

function InstancesStatusSelect({
  value,
  onChange,
}: Readonly<{
  value: QuickStatusPreset
  onChange: (patch: Partial<WorkflowInstanceListFilters>) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <Select
      value={value}
      onValueChange={(val) => onChange(PRESET_FILTER_PATCHES[(val as QuickStatusPreset) ?? "all"])}
    >
      <SelectTrigger className="w-[138px] text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">
          {workflowT("workflows.text.all_statuses", { defaultValue: "All Statuses" })}
        </SelectItem>
        <SelectItem value="running">
          {workflowT("workflows.text.running", { defaultValue: "Running" })}
        </SelectItem>
        <SelectItem value="finished">
          {workflowT("workflows.text.finished", { defaultValue: "Finished" })}
        </SelectItem>
        <SelectItem value="faulted">
          {workflowT("workflows.text.faulted", { defaultValue: "Faulted" })}
        </SelectItem>
        <SelectItem value="suspended">
          {workflowT("workflows.text.suspended", { defaultValue: "Suspended" })}
        </SelectItem>
        <SelectItem value="cancelled">
          {workflowT("workflows.text.cancelled", { defaultValue: "Cancelled" })}
        </SelectItem>
      </SelectContent>
    </Select>
  )
}

export function InstancesToolbar({
  filters,
  definitions,
  selectedCount,
  isFetching,
  isMutating,
  onChangeFilters,
  onRefresh,
  onBulkCancel,
  onBulkDelete,
}: Readonly<InstancesToolbarProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const activePreset = resolvePresetKey(filters)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b bg-muted/15 px-4 py-2.5 md:px-6">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.searchTerm}
            onChange={(e) => onChangeFilters({ searchTerm: e.target.value, page: 1 })}
            placeholder={workflowT("workflows.text.search_instance_or_correlation_id", {
              defaultValue: "Search instance or correlation ID...",
            })}
            className="h-8 pl-8 text-xs"
          />
        </div>

        <InstancesStatusSelect value={activePreset} onChange={onChangeFilters} />

        {definitions.length > 0 && (
          <Select
            value={filters.definitionId}
            onValueChange={(val) => onChangeFilters({ definitionId: val ?? "all", page: 1 })}
          >
            <SelectTrigger className="w-[172px] text-xs">
              <SelectValue
                placeholder={workflowT("workflows.text.all_workflows", {
                  defaultValue: "All Workflows",
                })}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {workflowT("workflows.text.all_workflows", { defaultValue: "All Workflows" })}
              </SelectItem>
              {definitions.map((def) => {
                const defId = def.definitionId ?? def.id ?? ""
                return (
                  <SelectItem key={defId} value={defId}>
                    {def.name || defId}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <InstancesBulkActions
          selectedCount={selectedCount}
          isMutating={isMutating}
          onBulkCancel={onBulkCancel}
          onBulkDelete={onBulkDelete}
        />
        <Button type="button" variant="outline" size="sm" onClick={onRefresh}>
          <RefreshCwIcon className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">
            {workflowT("workflows.text.refresh", { defaultValue: "Refresh" })}
          </span>
        </Button>
      </div>
    </div>
  )
}
