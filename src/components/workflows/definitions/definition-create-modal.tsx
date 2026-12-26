import * as React from "react"
import { cn } from "cn"
import {
  GitBranchIcon,
  ListOrderedIcon,
  PlusIcon,
  WaypointsIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import { formatWorkflowError } from "@/lib/workflows/elsa-api-parsers"
import { WORKFLOW_KIND_OPTIONS } from "@/lib/workflows/elsa-multi-kind"
import { generateUniqueWorkflowId } from "@/lib/workflows/workflow-id-factory"
import type { ElsaWorkflowKind } from "@/lib/workflows/workflow-types"

export interface CreateDefinitionInput {
  definitionId: string
  name: string
  description?: string
  kind: ElsaWorkflowKind
}

export interface DefinitionCreateModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending?: boolean
  onCreate: (input: CreateDefinitionInput) => Promise<void>
}

function WorkflowKindIcon({
  kind,
  className,
}: Readonly<{
  kind: ElsaWorkflowKind
  className?: string
}>) {
  if (kind === "sequence") return <ListOrderedIcon className={className} />
  if (kind === "statemachine") return <WaypointsIcon className={className} />
  return <GitBranchIcon className={className} />
}

function WorkflowKindPicker({
  value,
  onChange,
}: Readonly<{
  value: ElsaWorkflowKind
  onChange: (kind: ElsaWorkflowKind) => void
}>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">Workflow Type</Label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {WORKFLOW_KIND_OPTIONS.map((option) => {
          const active = value === option.kind
          return (
            <button
              key={option.kind}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.kind)}
              className={cn(
                "flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition-all",
                active
                  ? "border-primary bg-primary/5 ring-2 ring-primary/25"
                  : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
              )}
            >
              <div className="flex w-full items-center gap-1.5">
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-lg",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <WorkflowKindIcon kind={option.kind} className="size-3.5" />
                </span>
                <span className="truncate text-xs font-semibold">
                  {option.label}
                </span>
              </div>
              <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                {option.description}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function CreateDefinitionFormBody({
  kind,
  onChangeKind,
  onCreate,
  onCheckingChange,
}: Readonly<{
  kind: ElsaWorkflowKind
  onChangeKind: (kind: ElsaWorkflowKind) => void
  onCreate: (input: CreateDefinitionInput) => Promise<void>
  onCheckingChange: (checking: boolean) => void
}>) {
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setError(null)
    onCheckingChange(true)
    try {
      const definitionId = await generateUniqueWorkflowId()
      await onCreate({
        definitionId,
        name: name.trim(),
        description: description.trim() || undefined,
        kind,
      })
    } catch (err) {
      setError(
        formatWorkflowError(err, "Could not prepare a unique workflow ID.")
      )
    } finally {
      onCheckingChange(false)
    }
  }

  return (
    <form
      id="create-workflow-definition-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      <WorkflowKindPicker value={kind} onChange={onChangeKind} />

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Workflow Name</Label>
        <Input
          autoFocus
          required
          value={name}
          placeholder="e.g. Purchase Order Approval"
          onChange={(e) => setName(e.target.value)}
          className="h-9 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Description (Optional)</Label>
        <Textarea
          rows={3}
          value={description}
          placeholder="Briefly describe the trigger and purpose of this workflow..."
          onChange={(e) => setDescription(e.target.value)}
          className="text-xs"
        />
      </div>

      {error && (
        <p className="text-xs font-medium text-destructive">{error}</p>
      )}
    </form>
  )
}

export function DefinitionCreateModal({
  open,
  onOpenChange,
  isPending,
  onCreate,
}: Readonly<DefinitionCreateModalProps>) {
  const [kind, setKind] = React.useState<ElsaWorkflowKind>("flowchart")
  const [isCheckingId, setIsCheckingId] = React.useState(false)
  const busy = Boolean(isPending || isCheckingId)
  const activeOption =
    WORKFLOW_KIND_OPTIONS.find((item) => item.kind === kind) ??
    WORKFLOW_KIND_OPTIONS[0]

  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!next) setKind("flowchart")
        onOpenChange(next)
      }}
      title="Create Elsa Workflow"
      description={`Create a new ${activeOption.rootType} blueprint and open it in the React Flow Studio.`}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-workflow-definition-form"
            disabled={busy}
          >
            <PlusIcon className="size-3.5" />
            {busy ? "Creating..." : "Create & Open Studio"}
          </Button>
        </>
      }
    >
      <CreateDefinitionFormBody
        key={open ? "create-open" : "create-closed"}
        kind={kind}
        onChangeKind={setKind}
        onCreate={onCreate}
        onCheckingChange={setIsCheckingId}
      />
    </WorkflowResponsiveModal>
  )
}
