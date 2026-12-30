import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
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

export function RunTestFormFields({
  mode,
  versionOptions,
  correlationId,
  inputJson,
  onChangeMode,
  onChangeVersion,
  onChangeCorrelationId,
  onChangeInputJson,
  onSubmit,
}: Readonly<{
  mode: "execute" | "dispatch"
  versionOptions: "Latest" | "Published"
  correlationId: string
  inputJson: string
  onChangeMode: (next: "execute" | "dispatch") => void
  onChangeVersion: (next: "Latest" | "Published") => void
  onChangeCorrelationId: (next: string) => void
  onChangeInputJson: (next: string) => void
  onSubmit: (event: React.SyntheticEvent) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <form id="workflow-run-test-form" onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            {workflowT("workflows.text.execution_mode", { defaultValue: "Execution Mode" })}
          </Label>
          <Select
            value={mode}
            onValueChange={(v) => onChangeMode((v as "execute" | "dispatch") ?? "execute")}
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="execute">
                {workflowT("workflows.text.execute_wait", { defaultValue: "Execute (Wait)" })}
              </SelectItem>
              <SelectItem value="dispatch">
                {workflowT("workflows.text.dispatch_async", { defaultValue: "Dispatch (Async)" })}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            {workflowT("workflows.text.target_version", { defaultValue: "Target Version" })}
          </Label>
          <Select
            value={versionOptions}
            onValueChange={(v) => onChangeVersion((v as "Latest" | "Published") ?? "Latest")}
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Latest">
                {workflowT("workflows.text.latest_incl_draft", {
                  defaultValue: "Latest (incl. Draft)",
                })}
              </SelectItem>
              <SelectItem value="Published">
                {workflowT("workflows.text.published_only", { defaultValue: "Published Only" })}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.correlation_id_optional", {
            defaultValue: "Correlation ID (Optional)",
          })}
        </Label>
        <Input
          value={correlationId}
          placeholder={workflowT("workflowsUi.studio.runTest.correlationPlaceholder")}
          onChange={(e) => onChangeCorrelationId(e.target.value)}
          className="h-8 text-xs"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="workflow-run-test-input" className="text-xs">
          {workflowT("workflowsUi.studio.runTest.inputPayloadLabel")}
        </Label>
        <Textarea
          id="workflow-run-test-input"
          rows={5}
          value={inputJson}
          placeholder={"{\n  \n}"}
          onChange={(e) => onChangeInputJson(e.target.value)}
          className="font-mono text-xs"
        />
      </div>
    </form>
  )
}
