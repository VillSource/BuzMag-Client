import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { CopyIcon, GitBranchIcon, ListOrderedIcon, PlusIcon, WaypointsIcon } from "lucide-react"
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
  cloneSource?: Omit<CreateDefinitionInput, "definitionId">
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
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">
        {workflowT("workflows.text.workflow_type", { defaultValue: "Workflow Type" })}
      </Label>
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
                    active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  <WorkflowKindIcon kind={option.kind} className="size-3.5" />
                </span>
                <span className="truncate text-xs font-semibold">{option.label}</span>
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
  cloneSource,
  onChangeKind,
  onCreate,
  onCheckingChange,
}: Readonly<{
  kind: ElsaWorkflowKind
  cloneSource?: DefinitionCreateModalProps["cloneSource"]
  onChangeKind: (kind: ElsaWorkflowKind) => void
  onCreate: (input: CreateDefinitionInput) => Promise<void>
  onCheckingChange: (checking: boolean) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [name, setName] = React.useState(
    cloneSource ? workflowT("workflows.text.clone_name", { name: cloneSource.name }) : ""
  )
  const [description, setDescription] = React.useState(cloneSource?.description ?? "")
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
      setError(formatWorkflowError(err, workflowT("workflowsUi.definitions.create.idError")))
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
      {!cloneSource && <WorkflowKindPicker value={kind} onChange={onChangeKind} />}

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.workflow_name", { defaultValue: "Workflow Name" })}
        </Label>
        <Input
          autoFocus
          required
          value={name}
          placeholder={workflowT("workflows.text.e_g_purchase_order_approval", {
            defaultValue: "e.g. Purchase Order Approval",
          })}
          onChange={(e) => setName(e.target.value)}
          className="h-9 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.description_optional", {
            defaultValue: "Description (Optional)",
          })}
        </Label>
        <Textarea
          rows={3}
          value={description}
          placeholder={workflowT(
            "workflows.text.briefly_describe_the_trigger_and_purpose_of_this_workflow",
            { defaultValue: "Briefly describe the trigger and purpose of this workflow..." }
          )}
          onChange={(e) => setDescription(e.target.value)}
          className="text-xs"
        />
      </div>

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </form>
  )
}

export function DefinitionCreateModal({
  cloneSource,
  open,
  onOpenChange,
  isPending,
  onCreate,
}: Readonly<DefinitionCreateModalProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [selectedKind, setKind] = React.useState<ElsaWorkflowKind>("flowchart")
  const [isCheckingId, setIsCheckingId] = React.useState(false)
  const kind = cloneSource?.kind ?? selectedKind
  const { SubmitIcon, submitLabel } = cloneSource
    ? { SubmitIcon: CopyIcon, submitLabel: "workflows.text.clone_open" }
    : { SubmitIcon: PlusIcon, submitLabel: "workflows.text.create_open_studio" }
  const busy = Boolean(isPending || isCheckingId)
  const activeOption =
    WORKFLOW_KIND_OPTIONS.find((item) => item.kind === kind) ?? WORKFLOW_KIND_OPTIONS[0]

  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (busy) return
        if (!next) setKind("flowchart")
        onOpenChange(next)
      }}
      title={
        cloneSource
          ? workflowT("workflows.text.clone_workflow")
          : workflowT("workflows.text.create_elsa_workflow", {
              defaultValue: "Create Elsa Workflow",
            })
      }
      description={
        cloneSource
          ? workflowT("workflows.text.clone_description", { kind: activeOption.label })
          : workflowT("workflowsUi.definitions.create.description", {
              rootType: activeOption.rootType,
            })
      }
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="create-workflow-definition-form" disabled={busy}>
            <SubmitIcon className="size-3.5" />
            {workflowT(busy ? "workflows.text.creating" : submitLabel)}
          </Button>
        </>
      }
    >
      <CreateDefinitionFormBody
        key={open ? "create-open" : "create-closed"}
        cloneSource={cloneSource}
        kind={kind}
        onChangeKind={setKind}
        onCreate={onCreate}
        onCheckingChange={setIsCheckingId}
      />
    </WorkflowResponsiveModal>
  )
}
