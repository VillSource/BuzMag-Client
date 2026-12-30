import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, RocketIcon, SearchIcon, Trash2Icon, UndoDotIcon, UploadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  WorkflowDefinitionListFilters,
  WorkflowLabelModel,
} from "@/lib/workflows/workflow-types"

export interface DefinitionsToolbarProps {
  filters: WorkflowDefinitionListFilters
  labels: WorkflowLabelModel[]
  selectedCount: number
  isMutating?: boolean
  onChangeFilters: (patch: Partial<WorkflowDefinitionListFilters>) => void
  onOpenCreate: () => void
  onImportFile: (file: File) => void
  onBulkPublish: () => void
  onBulkRetract: () => void
  onBulkDelete: () => void
}

function DefinitionsFilterGroup({
  filters,
  labels,
  onChangeFilters,
}: Readonly<{
  filters: WorkflowDefinitionListFilters
  labels: WorkflowLabelModel[]
  onChangeFilters: (patch: Partial<WorkflowDefinitionListFilters>) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={filters.searchTerm}
          onChange={(e) => onChangeFilters({ searchTerm: e.target.value, page: 1 })}
          placeholder={workflowT("workflows.text.search_workflows", {
            defaultValue: "Search workflows...",
          })}
          className="h-8 pl-8 text-xs"
        />
      </div>

      <Select
        value={filters.statusFilter}
        onValueChange={(val) =>
          onChangeFilters({
            statusFilter: (val as WorkflowDefinitionListFilters["statusFilter"]) ?? "all",
            page: 1,
          })
        }
      >
        <SelectTrigger className="w-[132px] text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            {workflowT("workflows.text.all_statuses", { defaultValue: "All Statuses" })}
          </SelectItem>
          <SelectItem value="published">
            {workflowT("workflows.text.published", { defaultValue: "Published" })}
          </SelectItem>
          <SelectItem value="draft">
            {workflowT("workflows.text.drafts", { defaultValue: "Drafts" })}
          </SelectItem>
        </SelectContent>
      </Select>

      {labels.length > 0 && (
        <Select
          value={filters.labelId}
          onValueChange={(val) => onChangeFilters({ labelId: val ?? "all", page: 1 })}
        >
          <SelectTrigger className="w-[144px] text-xs">
            <SelectValue
              placeholder={workflowT("workflows.text.all_labels", { defaultValue: "All Labels" })}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {workflowT("workflows.text.all_labels", { defaultValue: "All Labels" })}
            </SelectItem>
            {labels.map((lbl) => (
              <SelectItem key={lbl.id} value={lbl.id}>
                {lbl.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

function DefinitionsBulkActions({
  selectedCount,
  isMutating,
  onBulkPublish,
  onBulkRetract,
  onBulkDelete,
}: Readonly<{
  selectedCount: number
  isMutating?: boolean
  onBulkPublish: () => void
  onBulkRetract: () => void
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
        onClick={onBulkPublish}
      >
        <RocketIcon className="size-3.5" />
        {workflowT("workflows.text.publish", { defaultValue: "Publish" })}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-7 text-xs"
        disabled={isMutating}
        onClick={onBulkRetract}
      >
        <UndoDotIcon className="size-3.5" />
        {workflowT("workflows.text.retract", { defaultValue: "Retract" })}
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

export function DefinitionsToolbar(props: Readonly<DefinitionsToolbarProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b bg-muted/15 px-4 py-2.5 md:px-6">
      <DefinitionsFilterGroup
        filters={props.filters}
        labels={props.labels}
        onChangeFilters={props.onChangeFilters}
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <DefinitionsBulkActions
          selectedCount={props.selectedCount}
          isMutating={props.isMutating}
          onBulkPublish={props.onBulkPublish}
          onBulkRetract={props.onBulkRetract}
          onBulkDelete={props.onBulkDelete}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) {
              props.onImportFile(file)
              e.target.value = ""
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <UploadIcon className="size-3.5" />
          <span className="hidden sm:inline">
            {workflowT("workflows.text.import_json", { defaultValue: "Import JSON" })}
          </span>
        </Button>

        <Button type="button" size="sm" onClick={props.onOpenCreate}>
          <PlusIcon className="size-3.5" />
          {workflowT("workflows.text.new_workflow", { defaultValue: "New Workflow" })}
        </Button>
      </div>
    </div>
  )
}
