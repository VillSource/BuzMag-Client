import * as React from "react"
import { PencilIcon, PlusIcon, TagIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { LabelFormModal } from "@/components/workflows/labels/label-form-modal"
import {
  WorkflowConfirmDeleteDialog,
  WorkflowErrorState,
  WorkflowListSkeleton,
  WorkflowPageHeader,
} from "@/components/workflows/shared/workflow-list-primitives"
import { WorkflowLabelPill } from "@/components/workflows/shared/workflow-status-badges"
import {
  useWorkflowLabelMutations,
  useWorkflowLabelsQuery,
} from "@/hooks/use-workflow-labels"
import type { WorkflowLabelModel } from "@/lib/workflows/workflow-types"

function LabelsMainBody({
  isLoading,
  isError,
  labels,
  onRetry,
  onOpenNew,
  onEdit,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  labels: WorkflowLabelModel[]
  onRetry: () => void
  onOpenNew: () => void
  onEdit: (label: WorkflowLabelModel) => void
  onDelete: (label: WorkflowLabelModel) => void
}>) {
  if (isLoading) return <WorkflowListSkeleton rows={4} />
  if (isError) return <WorkflowErrorState onRetry={onRetry} />
  if (labels.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <TagIcon className="size-5" />
            </EmptyMedia>
            <EmptyTitle>No workflow labels created</EmptyTitle>
            <EmptyDescription>
              Create color-coded labels to group workflows across modules.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" onClick={onOpenNew}>
              <PlusIcon className="size-3.5" />
              Create Label
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 md:p-6">
        {labels.map((lbl) => (
          <div
            key={lbl.id}
            className="flex items-start justify-between gap-2 rounded-2xl border bg-card p-4 shadow-2xs"
          >
            <div className="min-w-0 flex-1">
              <WorkflowLabelPill label={lbl} />
              {lbl.description && (
                <p className="mt-2 line-clamp-2 break-words text-xs text-muted-foreground">
                  {lbl.description}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onEdit(lbl)}
              >
                <PencilIcon className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => onDelete(lbl)}
              >
                <Trash2Icon className="size-3.5 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}

export function WorkflowLabelsWorkspace() {
  const labelsQuery = useWorkflowLabelsQuery()
  const mutations = useWorkflowLabelMutations()
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<WorkflowLabelModel | null>(null)
  const [deleting, setDeleting] = React.useState<WorkflowLabelModel | null>(
    null
  )

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <WorkflowPageHeader
        title="Workflow Labels"
        description="Color-coded tags used to classify and filter Elsa workflow definitions."
        actions={
          <Button size="sm" onClick={openNew}>
            <PlusIcon className="size-3.5" />
            New Label
          </Button>
        }
      />

      <LabelsMainBody
        isLoading={labelsQuery.isLoading}
        isError={labelsQuery.isError}
        labels={labelsQuery.labels}
        onRetry={() => void labelsQuery.refetch()}
        onOpenNew={openNew}
        onEdit={(lbl) => {
          setEditing(lbl)
          setFormOpen(true)
        }}
        onDelete={setDeleting}
      />

      <LabelFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initial={editing}
        isPending={mutations.isSavingLabel}
        onSave={async (input) => {
          if (editing) {
            await mutations.updateLabel(editing.id, input)
          } else {
            await mutations.createLabel(input)
          }
          setFormOpen(false)
        }}
      />

      <WorkflowConfirmDeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete workflow label?"
        description={`Remove "${deleting?.name}" from workflow label definitions?`}
        isPending={mutations.isDeletingLabel}
        onConfirm={() => {
          if (deleting) {
            void mutations.deleteLabel(deleting.id).then(() => setDeleting(null))
          }
        }}
      />
    </div>
  )
}
