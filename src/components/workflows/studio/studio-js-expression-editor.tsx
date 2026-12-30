import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { Code2Icon, Loader2Icon, Maximize2Icon } from "lucide-react"
import type * as MonacoApi from "monaco-editor"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Button } from "@/components/ui/button"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import { useWorkflowJsIntellisense } from "@/hooks/use-workflow-js-intellisense"
import { buildGetInputExpression, escapeJsStringLiteral } from "@/lib/workflows/elsa-js-typings"

const LazyMonacoEditor = React.lazy(() => import("@/components/shared/monaco-editor"))

function EditorSkeleton({ heightClass }: Readonly<{ heightClass?: string }>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div
      className={cn(
        "flex w-full items-center justify-center gap-1.5 rounded-lg border bg-muted/20 text-[11px] text-muted-foreground",
        heightClass ?? "h-[132px]"
      )}
    >
      <Loader2Icon className="size-3.5 animate-spin" />
      <span>
        {workflowT("workflows.text.loading_js_editor", { defaultValue: "Loading JS editor..." })}
      </span>
    </div>
  )
}

function InsertTokensBar({
  variables,
  workflowInputs,
  disabled,
  onInsert,
}: Readonly<{
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  disabled?: boolean
  onInsert: (snippet: string) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const validVars = variables.filter((v) => Boolean(v.name?.trim()))
  const validInputs = workflowInputs.filter((i) => Boolean(i.name?.trim()))
  if (validVars.length === 0 && validInputs.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-medium text-muted-foreground">
        {_resumeT("workflows.text.resume_2bf2d4ce60", { defaultValue: "Insert:" })}
      </span>
      {validVars.map((v) => {
        const name = v.name!.trim()
        return (
          <Button
            key={`var:${v.id || name}`}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="h-6 px-2 font-mono text-[10px]"
            onClick={() => onInsert(`getVariable('${escapeJsStringLiteral(name)}')`)}
          >
            var.{name}
          </Button>
        )
      })}
      {validInputs.map((inp) => {
        const name = inp.name!.trim()
        return (
          <Button
            key={`in:${name}`}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="h-6 border-sky-500/30 px-2 font-mono text-[10px] text-sky-700 dark:text-sky-300"
            onClick={() => onInsert(buildGetInputExpression(name))}
          >
            in.{name}
          </Button>
        )
      })}
    </div>
  )
}

function JsExpressionModal({
  open,
  label,
  value,
  variables,
  workflowInputs,
  readOnly,
  extraLibs,
  editorRef,
  onOpenChange,
  onChange,
  onInsert,
}: Readonly<{
  open: boolean
  label?: string
  value: string
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  readOnly?: boolean
  extraLibs: Array<{ uri: string; content: string }>
  editorRef: React.RefObject<MonacoApi.editor.IStandaloneCodeEditor | null>
  onOpenChange: (open: boolean) => void
  onChange: (nextValue: string) => void
  onInsert: (snippet: string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={
        label
          ? workflowT("workflowsUi.studio.jsEditor.modalTitle", { label })
          : workflowT("workflows.text.javascript_editor")
      }
      description={workflowT("workflows.text.use_ctrl_space_for_elsa_intellisense_autocomplete", {
        defaultValue: "Use Ctrl+Space for Elsa IntelliSense autocomplete.",
      })}
      desktopMaxWidthClass="sm:max-w-3xl"
    >
      <InsertTokensBar
        variables={variables}
        workflowInputs={workflowInputs}
        disabled={readOnly}
        onInsert={onInsert}
      />
      <React.Suspense fallback={<EditorSkeleton heightClass="h-[52vh]" />}>
        <LazyMonacoEditor
          value={value}
          language="javascript"
          readOnly={readOnly}
          extraLibs={extraLibs}
          onChange={onChange}
          editorRef={editorRef}
        />
      </React.Suspense>
    </WorkflowResponsiveModal>
  )
}

export interface StudioJsExpressionEditorProps {
  value: string
  label?: string
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  readOnly?: boolean
  heightClass?: string
  onChange: (nextValue: string) => void
}

export function StudioJsExpressionEditor(props: Readonly<StudioJsExpressionEditorProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const {
    value,
    label,
    definitionId,
    variables,
    workflowInputs,
    workflowOutputs,
    readOnly,
    heightClass,
    onChange,
  } = props
  const [expanded, setExpanded] = React.useState(false)
  const modalEditorRef = React.useRef<MonacoApi.editor.IStandaloneCodeEditor | null>(null)

  const intellisense = useWorkflowJsIntellisense({
    definitionId,
    variables,
    workflowInputs,
    workflowOutputs,
  })

  const extraLibs = React.useMemo(
    () => [
      { uri: "ts:elsa-server.d.ts", content: intellisense.serverDts },
      { uri: "ts:elsa-local.d.ts", content: intellisense.localDts },
    ],
    [intellisense.localDts, intellisense.serverDts]
  )

  const insertIntoModalEditor = (snippet: string) => {
    const editor = modalEditorRef.current
    if (!editor) {
      onChange(value ? `${value}${snippet}` : snippet)
      return
    }
    const selection = editor.getSelection()
    if (selection) {
      editor.executeEdits("insert-token", [{ range: selection, text: snippet }])
      editor.focus()
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[10px] text-muted-foreground">
          <Code2Icon className="size-3 shrink-0" />
          <span className="truncate font-medium">
            {workflowT("workflowsUi.studio.inputMode.javascript")}
          </span>
          {intellisense.isFetching && <Loader2Icon className="size-2.5 shrink-0 animate-spin" />}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          title={workflowT("workflows.text.expand_javascript_editor", {
            defaultValue: "Expand JavaScript editor",
          })}
          onClick={() => setExpanded(true)}
        >
          <Maximize2Icon className="size-3" />
        </Button>
      </div>

      <React.Suspense fallback={<EditorSkeleton heightClass={heightClass} />}>
        <LazyMonacoEditor
          value={value}
          language="javascript"
          readOnly={readOnly}
          compact
          className={heightClass}
          extraLibs={extraLibs}
          onChange={onChange}
        />
      </React.Suspense>

      <JsExpressionModal
        open={expanded}
        label={label}
        value={value}
        variables={variables}
        workflowInputs={workflowInputs}
        readOnly={readOnly}
        extraLibs={extraLibs}
        editorRef={modalEditorRef}
        onOpenChange={setExpanded}
        onChange={onChange}
        onInsert={insertIntoModalEditor}
      />
    </div>
  )
}
