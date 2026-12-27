import * as React from "react"
import { cn } from "cn"
import type * as MonacoApi from "monaco-editor"
import { ThemeContext } from "@/components/theme-context"
import {
  ensureMonacoSetup,
  getMonacoOverflowWidgetsNode,
  type MonacoExtraLib,
  syncMonacoExtraLibs,
  syncMonacoOverflowTheme,
} from "@/lib/monaco-setup"

export interface MonacoEditorProps {
  value: string
  language?: string
  readOnly?: boolean
  compact?: boolean
  className?: string
  extraLibs?: MonacoExtraLib[]
  onChange: (nextValue: string) => void
  editorRef?: React.RefObject<MonacoApi.editor.IStandaloneCodeEditor | null>
}

function buildEditorOptions(init: {
  value: string
  language: string
  monacoTheme: "vs" | "vs-dark"
  readOnly: boolean
  compact: boolean
}): MonacoApi.editor.IStandaloneEditorConstructionOptions {
  return {
    value: init.value,
    language: init.language,
    theme: init.monacoTheme,
    readOnly: init.readOnly,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    folding: false,
    glyphMargin: false,
    lineDecorationsWidth: init.compact ? 6 : 10,
    lineNumbersMinChars: init.compact ? 2 : 3,
    lineNumbers: init.compact ? "off" : "on",
    overviewRulerLanes: 0,
    renderLineHighlight: init.compact ? "none" : "line",
    wordWrap: "on",
    fontSize: 12,
    tabSize: 2,
    padding: { top: 6, bottom: 6 },
    automaticLayout: true,
    fixedOverflowWidgets: true,
    overflowWidgetsDomNode: getMonacoOverflowWidgetsNode(init.monacoTheme),
    suggestOnTriggerCharacters: true,
    quickSuggestions: { other: true, comments: false, strings: true },
    scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
  }
}

export function MonacoEditor({
  value,
  language = "javascript",
  readOnly,
  compact,
  className,
  extraLibs,
  onChange,
  editorRef,
}: Readonly<MonacoEditorProps>) {
  const themeCtx = React.useContext(ThemeContext)
  const monacoTheme: "vs" | "vs-dark" =
    themeCtx?.theme === "dark" ? "vs-dark" : "vs"

  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const instanceRef = React.useRef<MonacoApi.editor.IStandaloneCodeEditor | null>(
    null
  )
  const onChangeRef = React.useRef(onChange)
  const isApplyingExternalRef = React.useRef(false)
  const initialRef = React.useRef({
    value,
    language,
    monacoTheme,
    readOnly: Boolean(readOnly),
    compact: Boolean(compact),
    extraLibs,
    editorRef,
  })

  React.useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  React.useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const init = initialRef.current
    const externalRef = init.editorRef
    const monaco = ensureMonacoSetup()
    syncMonacoExtraLibs(init.extraLibs)

    const editor = monaco.editor.create(container, buildEditorOptions(init))
    instanceRef.current = editor
    if (externalRef) externalRef.current = editor

    const sub = editor.onDidChangeModelContent(() => {
      if (isApplyingExternalRef.current) return
      onChangeRef.current(editor.getValue())
    })

    return () => {
      sub.dispose()
      if (externalRef) externalRef.current = null
      instanceRef.current = null
      editor.getModel()?.dispose()
      editor.dispose()
    }
  }, [])

  React.useEffect(() => {
    syncMonacoExtraLibs(extraLibs)
  }, [extraLibs])

  React.useEffect(() => {
    const editor = instanceRef.current
    if (!editor) return
    syncMonacoOverflowTheme(monacoTheme)
    editor.updateOptions({
      readOnly: Boolean(readOnly),
      theme: monacoTheme,
    })
  }, [monacoTheme, readOnly])

  React.useEffect(() => {
    const editor = instanceRef.current
    if (!editor || editor.getValue() === value) return
    isApplyingExternalRef.current = true
    const pos = editor.getPosition()
    editor.setValue(value)
    if (pos) editor.setPosition(pos)
    isApplyingExternalRef.current = false
  }, [value])

  return (
    <div
      ref={containerRef}
      className={cn(
        "min-h-0 w-full overflow-hidden rounded-lg border bg-background",
        compact ? "h-[132px]" : "h-[52vh]",
        className
      )}
    />
  )
}

export default MonacoEditor
