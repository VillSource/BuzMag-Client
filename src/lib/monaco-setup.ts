import * as monaco from "monaco-editor/editor/editor.api"
import "monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching"
import "monaco-editor/editor/contrib/comment/browser/comment"
import "monaco-editor/editor/contrib/contextmenu/browser/contextmenu"
import "monaco-editor/editor/contrib/hover/browser/hoverContribution"
import "monaco-editor/editor/contrib/parameterHints/browser/parameterHints"
import "monaco-editor/editor/contrib/snippet/browser/snippetController2"
import "monaco-editor/editor/contrib/suggest/browser/suggestController"
import "monaco-editor/languages/definitions/javascript/register"
import "monaco-editor/languages/features/json/register"
import {
  javascriptDefaults,
  ScriptTarget,
} from "monaco-editor/languages/features/typescript/register"
import EditorWorker from "monaco-editor/editor/editor.worker?worker"
import JsonWorker from "monaco-editor/languages/features/json/json.worker?worker"
import TsWorker from "monaco-editor/languages/features/typescript/ts.worker?worker"

export interface MonacoExtraLib {
  uri: string
  content: string
}

let initialized = false
let overflowNode: HTMLDivElement | null = null
const activeLibs = new Map<
  string,
  { content: string; disposable: monaco.IDisposable }
>()

const OVERFLOW_STYLE_ID = "monaco-overflow-root-style"

const OVERFLOW_CSS = [
  ".monaco-overflow-root{position:fixed;top:0;left:0;width:0;height:0;z-index:9999;pointer-events:none;overflow:visible}",
  ".monaco-overflow-root .suggest-widget,.monaco-overflow-root .parameter-hints-widget,.monaco-overflow-root .monaco-hover,.monaco-overflow-root .monaco-menu-container,.monaco-overflow-root .context-view{pointer-events:auto;z-index:9999}",
  ".monaco-overflow-root .monaco-menu-container,.monaco-overflow-root .monaco-menu{background:var(--popover)!important;color:var(--popover-foreground)!important;border:1px solid var(--border)!important;border-radius:8px!important;box-shadow:0 10px 25px -5px rgb(0 0 0 / .22),0 4px 10px -4px rgb(0 0 0 / .16)!important;overflow:hidden}",
  ".monaco-overflow-root .monaco-menu .actions-container{padding:4px!important;margin:0!important;list-style:none!important}",
  ".monaco-overflow-root .monaco-menu .action-item{display:flex!important;align-items:center!important;border-radius:5px!important;margin:1px 0!important}",
  ".monaco-overflow-root .monaco-menu .action-menu-item{display:flex!important;align-items:center!important;justify-content:space-between!important;width:100%!important;padding:5px 10px!important;gap:16px!important;font-size:12px!important;line-height:1.4!important;color:var(--popover-foreground)!important;background:transparent!important;border-radius:5px!important;cursor:pointer!important}",
  ".monaco-overflow-root .monaco-menu .action-menu-item:hover,.monaco-overflow-root .monaco-menu .action-item.focused .action-menu-item{background:var(--accent)!important;color:var(--accent-foreground)!important}",
  ".monaco-overflow-root .monaco-menu .action-item.disabled .action-menu-item{opacity:.45!important;cursor:not-allowed!important}",
  ".monaco-overflow-root .monaco-menu .action-label{color:inherit!important;font-size:12px!important;padding:0!important}",
  ".monaco-overflow-root .monaco-menu .keybinding{color:var(--muted-foreground)!important;font-size:11px!important;opacity:.85!important;padding:0!important}",
  ".monaco-overflow-root .monaco-menu .action-label.separator{display:block!important;height:1px!important;width:100%!important;margin:4px 0!important;padding:0!important;background:var(--border)!important;border:0!important}",
  ".monaco-overflow-root .monaco-menu .menu-item-check{display:none!important}",
  ".monaco-overflow-root .suggest-widget,.monaco-overflow-root .monaco-hover,.monaco-overflow-root .parameter-hints-widget{background:var(--popover)!important;color:var(--popover-foreground)!important;border:1px solid var(--border)!important;border-radius:8px!important;box-shadow:0 10px 25px -5px rgb(0 0 0 / .22),0 4px 10px -4px rgb(0 0 0 / .16)!important}",
].join("")

export function syncMonacoOverflowTheme(theme: "vs" | "vs-dark") {
  if (!overflowNode) return
  overflowNode.className = `monaco-editor monaco-overflow-root ${theme}`
}

export function getMonacoOverflowWidgetsNode(
  theme: "vs" | "vs-dark"
): HTMLElement {
  if (!document.getElementById(OVERFLOW_STYLE_ID)) {
    const style = document.createElement("style")
    style.id = OVERFLOW_STYLE_ID
    style.textContent = OVERFLOW_CSS
    document.head.appendChild(style)
  }
  if (!overflowNode) {
    overflowNode = document.createElement("div")
    document.body.appendChild(overflowNode)
  }
  syncMonacoOverflowTheme(theme)
  return overflowNode
}

type MonacoEnvGlobal = typeof globalThis & {
  MonacoEnvironment?: {
    getWorker: (_moduleId: string, label: string) => Worker
  }
}

export function ensureMonacoSetup() {
  if (initialized) return monaco
  initialized = true

  const g = globalThis as MonacoEnvGlobal
  g.MonacoEnvironment = {
    getWorker(_moduleId: string, label: string) {
      if (label === "json") {
        return new JsonWorker()
      }
      if (label === "typescript" || label === "javascript") {
        return new TsWorker()
      }
      return new EditorWorker()
    },
  }

  javascriptDefaults.setCompilerOptions({
    target: ScriptTarget.ES2020,
    allowJs: true,
    checkJs: false,
    allowNonTsExtensions: true,
    noEmit: true,
  })

  javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: true,
    noSyntaxValidation: false,
  })

  javascriptDefaults.setEagerModelSync(true)
  return monaco
}

export function syncMonacoExtraLibs(libs?: MonacoExtraLib[]) {
  if (!libs || libs.length === 0) return
  ensureMonacoSetup()

  for (const lib of libs) {
    const existing = activeLibs.get(lib.uri)
    if (existing?.content === lib.content) continue
    existing?.disposable.dispose()
    if (lib.content) {
      activeLibs.set(lib.uri, {
        content: lib.content,
        disposable: javascriptDefaults.addExtraLib(lib.content, lib.uri),
      })
    } else {
      activeLibs.delete(lib.uri)
    }
  }
}

export type { monaco }
