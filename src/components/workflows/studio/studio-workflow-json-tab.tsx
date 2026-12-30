import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CheckIcon, CopyIcon, RotateCcwIcon, UploadIcon } from "lucide-react"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { DefinitionPublishBadge } from "@/components/workflows/shared/workflow-status-badges"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"

export function StudioWorkflowVersionsTab({
  versions,
  currentVersion,
  isReverting,
  readOnly,
  onRevert,
}: Readonly<{
  versions: LinkedWorkflowDefinitionSummary[]
  currentVersion?: number | string
  isReverting?: boolean
  readOnly?: boolean
  onRevert: (version: number) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  if (versions.length === 0) {
    return (
      <p className="p-6 text-center text-xs text-muted-foreground">
        {_resumeT("workflows.text.resume_45c5fa9c12", {
          defaultValue: "Version history will appear once saved versions are available.",
        })}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2 p-3.5">
      {versions.map((ver) => {
        const verNum = Number(ver.version ?? 1)
        const isCurrent = String(ver.version) === String(currentVersion)
        return (
          <div
            key={ver.id ?? verNum}
            className="flex items-center justify-between gap-2 rounded-xl border bg-card p-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs font-semibold">v{verNum}</span>
                <DefinitionPublishBadge isPublished={ver.isPublished} isReadonly={ver.isReadonly} />
                {ver.isLatest && (
                  <Badge variant="secondary" className="text-[10px]">
                    {_resumeT("workflows.text.resume_decd7ca800", { defaultValue: "Latest" })}
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {workflowT("workflows.text.created", { defaultValue: "Created" })}{" "}
                {formatRelativeTimestamp(ver.createdAt)}
              </p>
            </div>
            {!readOnly && !isCurrent && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={isReverting}
                onClick={() => onRevert(verNum)}
              >
                <RotateCcwIcon className="size-3.5" />
                {_resumeT("workflows.text.resume_272607a7bd", { defaultValue: "Revert" })}
              </Button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function StudioWorkflowJsonTab({
  buildSerializedModel,
  readOnly,
  onApplyJson,
}: Readonly<{
  buildSerializedModel: () => WorkflowDefinitionModel | null
  readOnly?: boolean
  onApplyJson: (jsonText: string) => boolean
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const serialized = React.useMemo(
    () => JSON.stringify(buildSerializedModel(), null, 2),
    [buildSerializedModel]
  )
  const [editedText, setEditedText] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

  const displayText = editedText ?? serialized

  const handleCopy = async () => {
    await navigator.clipboard.writeText(displayText)
    setCopied(true)
    toast.add({ type: "success", title: _resumeT("workflowsUi.studio.json.copiedToast") })
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex flex-col gap-2.5 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold">{_resumeT("workflowsUi.studio.json.heading")}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <CheckIcon className="size-3.5 text-emerald-500" />
            ) : (
              <CopyIcon className="size-3.5" />
            )}
            {_resumeT("workflows.text.resume_af74f7c536", { defaultValue: "Copy" })}
          </Button>
          {!readOnly && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => {
                if (onApplyJson(displayText)) {
                  setEditedText(null)
                }
              }}
            >
              <UploadIcon className="size-3.5" />
              {_resumeT("workflows.text.resume_2ee9b3d1d7", { defaultValue: "Apply to Canvas" })}
            </Button>
          )}
        </div>
      </div>

      <Textarea
        rows={20}
        value={displayText}
        readOnly={readOnly}
        onChange={(e) => setEditedText(e.target.value)}
        className="font-mono text-[11px] leading-relaxed"
      />
    </div>
  )
}
