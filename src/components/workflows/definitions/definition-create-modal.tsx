import * as React from "react"
import { PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import { formatWorkflowError } from "@/lib/workflows/elsa-api-parsers"
import { generateUniqueWorkflowId } from "@/lib/workflows/workflow-id-factory"

export interface CreateDefinitionInput {
  definitionId: string
  name: string
  description?: string
}

export interface DefinitionCreateModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending?: boolean
  onCreate: (input: CreateDefinitionInput) => Promise<void>
}

function CreateDefinitionFormBody({
  onCreate,
  onCheckingChange,
}: {
  onCreate: (input: CreateDefinitionInput) => Promise<void>
  onCheckingChange: (checking: boolean) => void
}) {
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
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
}: DefinitionCreateModalProps) {
  const [isCheckingId, setIsCheckingId] = React.useState(false)
  const busy = Boolean(isPending || isCheckingId)

  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title="Create Elsa Workflow"
      description="Create a new Elsa.Flowchart blueprint and open it in the React Flow Studio."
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
        onCreate={onCreate}
        onCheckingChange={setIsCheckingId}
      />
    </WorkflowResponsiveModal>
  )
}
