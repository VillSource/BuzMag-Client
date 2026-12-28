// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, render } from "@testing-library/react"
import type * as MonacoApi from "monaco-editor"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ThemeContext, type ThemeContextValue } from "@/components/theme-context"
import { MonacoEditor } from "./monaco-editor"

type ChangeListener = () => void

let currentValue = ""
let changeListener: ChangeListener | null = null
const mockDisposeSub = vi.fn()
const mockDisposeModel = vi.fn()
const mockDisposeEditor = vi.fn()
const mockUpdateOptions = vi.fn()
const mockSetPosition = vi.fn()
const mockGetPosition = vi.fn(() => ({ lineNumber: 1, column: 3 }))
const mockSetValue = vi.fn((next: string) => {
  currentValue = next
  changeListener?.()
})

const mockEditor = {
  getValue: vi.fn(() => currentValue),
  setValue: mockSetValue,
  getPosition: mockGetPosition,
  setPosition: mockSetPosition,
  updateOptions: mockUpdateOptions,
  getModel: vi.fn(() => ({ dispose: mockDisposeModel })),
  dispose: mockDisposeEditor,
  onDidChangeModelContent: vi.fn((listener: ChangeListener) => {
    changeListener = listener
    return { dispose: mockDisposeSub }
  }),
}

const mockCreate = vi.fn((_container: HTMLElement, options: { value?: string }) => {
  currentValue = options.value ?? ""
  return mockEditor
})

const mockEnsureMonacoSetup = vi.fn(() => ({ editor: { create: mockCreate } }))
const mockGetOverflowNode = vi.fn(() => document.createElement("div"))
const mockSyncExtraLibs = vi.fn()
const mockSyncOverflowTheme = vi.fn()

vi.mock("@/lib/monaco-setup", () => ({
  ensureMonacoSetup: () => mockEnsureMonacoSetup(),
  getMonacoOverflowWidgetsNode: () => mockGetOverflowNode(),
  syncMonacoExtraLibs: (libs?: unknown) => mockSyncExtraLibs(libs),
  syncMonacoOverflowTheme: (theme: string) => mockSyncOverflowTheme(theme),
}))

beforeEach(() => {
  currentValue = ""
  changeListener = null
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

const LIGHT_THEME_CTX: ThemeContextValue = {
  theme: "light",
  setTheme: vi.fn(),
  toggleTheme: vi.fn(),
}

const DARK_THEME_CTX: ThemeContextValue = {
  theme: "dark",
  setTheme: vi.fn(),
  toggleTheme: vi.fn(),
}

function renderWithTheme(ui: React.ReactElement, theme: "light" | "dark") {
  const ctx = theme === "dark" ? DARK_THEME_CTX : LIGHT_THEME_CTX
  return render(<ThemeContext.Provider value={ctx}>{ui}</ThemeContext.Provider>)
}

describe("MonacoEditor", () => {
  it("creates monaco editor with default options, attaches ref, and disposes on unmount", () => {
    const editorRef = React.createRef<MonacoApi.editor.IStandaloneCodeEditor | null>()
    const extraLibs = [{ content: "declare const x: number;", filePath: "ts:x.d.ts" }]

    const { container, unmount } = render(
      <MonacoEditor
        value="const a = 1"
        onChange={vi.fn()}
        extraLibs={extraLibs}
        editorRef={editorRef}
      />
    )

    expect(mockEnsureMonacoSetup).toHaveBeenCalledTimes(1)
    expect(mockSyncExtraLibs).toHaveBeenCalledWith(extraLibs)
    expect(mockCreate).toHaveBeenCalledWith(
      container.firstChild,
      expect.objectContaining({
        value: "const a = 1",
        language: "javascript",
        theme: "vs",
        readOnly: false,
        lineNumbers: "on",
      })
    )
    expect(editorRef.current).toBe(mockEditor)
    expect(container.firstChild).toHaveClass("h-[52vh]")

    unmount()
    expect(mockDisposeSub).toHaveBeenCalledTimes(1)
    expect(mockDisposeModel).toHaveBeenCalledTimes(1)
    expect(mockDisposeEditor).toHaveBeenCalledTimes(1)
    expect(editorRef.current).toBeNull()
  })

  it("applies compact styling, dark theme, and updates options when props change", () => {
    const { container, rerender } = renderWithTheme(
      <MonacoEditor value="" onChange={vi.fn()} compact readOnly={false} className="extra-cls" />,
      "dark"
    )

    expect(container.firstChild).toHaveClass("h-[132px]", "extra-cls")
    expect(mockCreate).toHaveBeenCalledWith(
      container.firstChild,
      expect.objectContaining({
        theme: "vs-dark",
        lineNumbers: "off",
        renderLineHighlight: "none",
      })
    )

    rerender(
      <ThemeContext.Provider value={LIGHT_THEME_CTX}>
        <MonacoEditor value="" onChange={vi.fn()} compact readOnly />
      </ThemeContext.Provider>
    )

    expect(mockSyncOverflowTheme).toHaveBeenCalledWith("vs")
    expect(mockUpdateOptions).toHaveBeenCalledWith({ readOnly: true, theme: "vs" })
  })

  it("emits onChange for user edits but suppresses external value updates", () => {
    const onChange = vi.fn()
    const { rerender } = render(<MonacoEditor value="initial" onChange={onChange} />)

    // External update should NOT trigger onChange and should preserve cursor position
    rerender(<MonacoEditor value="external" onChange={onChange} />)
    expect(mockSetValue).toHaveBeenCalledWith("external")
    expect(mockSetPosition).toHaveBeenCalledWith({ lineNumber: 1, column: 3 })
    expect(onChange).not.toHaveBeenCalled()

    // Same value should skip setValue
    mockSetValue.mockClear()
    rerender(<MonacoEditor value="external" onChange={onChange} />)
    expect(mockSetValue).not.toHaveBeenCalled()

    // Simulated user edit triggers onChange
    currentValue = "user typed"
    changeListener?.()
    expect(onChange).toHaveBeenCalledWith("user typed")
  })
})
