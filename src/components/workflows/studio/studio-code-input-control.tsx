import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { BracesIcon, Loader2Icon, Maximize2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"

const LazyMonacoEditor = React.lazy(() => import("@/components/shared/monaco-editor"))

function CodeEditorFallback({
  heightClass = "h-[120px]",
}: Readonly<{
  heightClass?: string
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div
      className={`flex ${heightClass} w-full items-center justify-center gap-1.5 rounded-lg border bg-muted/20 text-[11px] text-muted-foreground`}
    >
      <Loader2Icon className="size-3.5 animate-spin" />
      <span>
        {workflowT("workflows.text.loading_editor", { defaultValue: "Loading editor..." })}
      </span>
    </div>
  )
}

function tryFormatJson(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return raw
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return raw
  }
}

export function CodeInputControl({
  value,
  language,
  label,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  language: string
  label?: string
  disabled?: boolean
  onChange: (nextValue: string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [expanded, setExpanded] = React.useState(false)
  let text = ""
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    text = String(value)
  } else if (value !== null && value !== undefined) {
    text = JSON.stringify(value, null, 2)
  }
  const isJson = language.toLowerCase() === "json"

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[10px] text-muted-foreground">
          <BracesIcon className="size-3 shrink-0" />
          <span className="truncate font-mono uppercase">{language}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {isJson && !disabled && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-5 px-1.5 text-[10px]"
              onClick={() => onChange(tryFormatJson(text))}
            >
              {workflowT("workflows.text.format", { defaultValue: "Format" })}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={workflowT("workflowsUi.studio.codeEditor.expand", { language })}
            onClick={() => setExpanded(true)}
          >
            <Maximize2Icon className="size-3" />
          </Button>
        </div>
      </div>

      <React.Suspense fallback={<CodeEditorFallback />}>
        <LazyMonacoEditor
          value={text}
          language={language}
          readOnly={disabled}
          compact
          className="h-[140px]"
          onChange={onChange}
        />
      </React.Suspense>

      <WorkflowResponsiveModal
        open={expanded}
        onOpenChange={setExpanded}
        title={
          label
            ? workflowT("workflowsUi.studio.codeEditor.modalTitleWithLabel", {
                label,
                language: language.toUpperCase(),
              })
            : workflowT("workflowsUi.studio.codeEditor.modalTitle", {
                language: language.toUpperCase(),
              })
        }
        desktopMaxWidthClass="sm:max-w-3xl"
      >
        <React.Suspense fallback={<CodeEditorFallback heightClass="h-[52vh]" />}>
          <LazyMonacoEditor
            value={text}
            language={language}
            readOnly={disabled}
            onChange={onChange}
          />
        </React.Suspense>
      </WorkflowResponsiveModal>
    </div>
  )
}
