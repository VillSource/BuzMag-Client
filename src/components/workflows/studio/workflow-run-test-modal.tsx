import * as React from "react"
import { PlayIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import type { WorkflowRunRequestPayload } from "@/lib/workflows/workflow-types"

export interface WorkflowRunTestModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  definitionId: string
  workflowName?: string | null
  isPending?: boolean
  onRun: (payload: WorkflowRunRequestPayload) => Promise<void>
}

function RunTestFormFields({
  mode,
  versionOptions,
  correlationId,
  inputJson,
  onChangeMode,
  onChangeVersion,
  onChangeCorrelationId,
  onChangeInputJson,
  onSubmit,
}: {
  mode: "execute" | "dispatch"
  versionOptions: "Latest" | "Published"
  correlationId: string
  inputJson: string
  onChangeMode: (next: "execute" | "dispatch") => void
  onChangeVersion: (next: "Latest" | "Published") => void
  onChangeCorrelationId: (next: string) => void
  onChangeInputJson: (next: string) => void
  onSubmit: (event: React.FormEvent) => void
}) {
  return (
    <form
      id="workflow-run-test-form"
      onSubmit={onSubmit}
      className="flex flex-col gap-3.5"
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Execution Mode</Label>
          <Select
            value={mode}
            onValueChange={(v) =>
              onChangeMode((v as "execute" | "dispatch") ?? "execute")
            }
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="execute">Execute (Wait)</SelectItem>
              <SelectItem value="dispatch">Dispatch (Async)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Target Version</Label>
          <Select
            value={versionOptions}
            onValueChange={(v) =>
              onChangeVersion((v as "Latest" | "Published") ?? "Latest")
            }
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Latest">Latest (incl. Draft)</SelectItem>
              <SelectItem value="Published">Published Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Correlation ID (Optional)</Label>
        <Input
          value={correlationId}
          placeholder="e.g. ORD-2026-0042"
          onChange={(e) => onChangeCorrelationId(e.target.value)}
          className="h-8 text-xs"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Input Payload JSON (Optional)</Label>
        <Textarea
          rows={5}
          value={inputJson}
          onChange={(e) => onChangeInputJson(e.target.value)}
          className="font-mono text-xs"
        />
      </div>
    </form>
  )
}

export function WorkflowRunTestModal({
  open,
  onOpenChange,
  definitionId,
  workflowName,
  isPending,
  onRun,
}: WorkflowRunTestModalProps) {
  const [mode, setMode] = React.useState<"execute" | "dispatch">("execute")
  const [versionOptions, setVersionOptions] = React.useState<
    "Latest" | "Published"
  >("Latest")
  const [correlationId, setCorrelationId] = React.useState("")
  const [inputJson, setInputJson] = React.useState("{\n  \n}")

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = inputJson.trim()
    if (trimmed && trimmed !== "{}") {
      try {
        JSON.parse(trimmed)
      } catch {
        toast.add({
          type: "error",
          title: "Invalid Input JSON",
          description: "Please provide a valid JSON object for workflow input.",
        })
        return
      }
    }
    await onRun({
      definitionId,
      mode,
      versionOptions,
      correlationId: correlationId.trim() || undefined,
      inputJson: trimmed && trimmed !== "{}" ? trimmed : undefined,
    })
  }

  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={`Run ${workflowName || "Workflow"}`}
      description="Trigger an Elsa workflow execution and inspect its live steps."
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="workflow-run-test-form"
            disabled={isPending}
          >
            <PlayIcon className="size-3.5" />
            {isPending ? "Starting..." : "Start Execution"}
          </Button>
        </>
      }
    >
      <RunTestFormFields
        mode={mode}
        versionOptions={versionOptions}
        correlationId={correlationId}
        inputJson={inputJson}
        onChangeMode={setMode}
        onChangeVersion={setVersionOptions}
        onChangeCorrelationId={setCorrelationId}
        onChangeInputJson={setInputJson}
        onSubmit={(e) => void handleSubmit(e)}
      />
    </WorkflowResponsiveModal>
  )
}
