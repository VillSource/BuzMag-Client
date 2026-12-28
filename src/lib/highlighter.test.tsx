import { beforeEach, describe, expect, it, vi } from "vitest"
import { isValidElement } from "react"

const mocks = vi.hoisted(() => {
  const mockLoadLanguage = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  const mockLoadedLanguages: string[] = []
  const mockGetLoadedLanguages = vi.fn(() => mockLoadedLanguages)
  const mockCodeToTokens = vi.fn((code: string) => ({
    tokens: code.split("\n").map((line, i) => [
      {
        offset: i * 10,
        content: line,
        htmlStyle: { "--shiki-light": "#111", "--shiki-dark": "#eee" },
      },
    ]),
  }))
  const mockGetLastGrammarState = vi.fn(() => ({ id: "grammar-state" }))
  const mockCreateHighlighterCore = vi.fn().mockResolvedValue({
    getLoadedLanguages: mockGetLoadedLanguages,
    loadLanguage: mockLoadLanguage,
    codeToTokens: mockCodeToTokens,
    getLastGrammarState: mockGetLastGrammarState,
  })
  const mockCreateJavaScriptRegexEngine = vi.fn(() => ({ kind: "js-engine" }))
  return {
    mockLoadLanguage,
    mockLoadedLanguages,
    mockGetLoadedLanguages,
    mockCodeToTokens,
    mockGetLastGrammarState,
    mockCreateHighlighterCore,
    mockCreateJavaScriptRegexEngine,
  }
})

vi.mock("shiki/core", () => ({
  createHighlighterCore: mocks.mockCreateHighlighterCore,
}))

vi.mock("shiki/engine/javascript", () => ({
  createJavaScriptRegexEngine: mocks.mockCreateJavaScriptRegexEngine,
}))

import { highlightCode, loadHighlighter } from "@/lib/highlighter"

describe("highlighter (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.mockLoadedLanguages.length = 0
  })

  it("returns null for unsupported or empty language names", async () => {
    expect(await loadHighlighter("")).toBeNull()
    expect(await loadHighlighter("cobol")).toBeNull()
    expect(await highlightCode("SELECT 1", "brainfuck")).toBeNull()
    expect(mocks.mockCreateHighlighterCore).not.toHaveBeenCalled()
  })

  it("resolves language aliases case-insensitively and loads once", async () => {
    const loader = await loadHighlighter("TS")
    expect(loader).not.toBeNull()
    expect(mocks.mockCreateHighlighterCore).toHaveBeenCalledTimes(1)
    expect(mocks.mockLoadLanguage).toHaveBeenCalledTimes(1)

    mocks.mockLoadedLanguages.push("typescript")
    const loader2 = await loadHighlighter("typescript")
    expect(loader2).not.toBeNull()
    expect(mocks.mockCreateHighlighterCore).toHaveBeenCalledTimes(1)
    expect(mocks.mockLoadLanguage).toHaveBeenCalledTimes(1)
  })

  it("highlights code into one array of React span elements per line and returns grammar state", async () => {
    mocks.mockLoadedLanguages.push("javascript")
    const loader = await loadHighlighter("js")
    expect(loader).not.toBeNull()

    const result = loader!.highlight("const a = 1\nconst b = 2")
    expect(result.lines).toHaveLength(2)
    expect(result.state).toEqual({ id: "grammar-state" })

    const firstToken = result.lines[0]?.[0]
    expect(isValidElement(firstToken)).toBe(true)
    expect(firstToken?.props.children).toBe("const a = 1")
    expect(firstToken?.props.className).toContain("--shiki-light")
  })

  it("tokenizes ANSI line-by-line without calling loadLanguage", async () => {
    const loader = await loadHighlighter("ANSI")
    expect(loader).not.toBeNull()
    expect(mocks.mockLoadLanguage).not.toHaveBeenCalled()

    const result = loader!.highlight("line1\nline2")
    expect(mocks.mockCodeToTokens).toHaveBeenCalledTimes(2)
    expect(result.lines).toHaveLength(2)
  })

  it("highlightCode returns rendered lines directly for supported languages", async () => {
    mocks.mockLoadedLanguages.push("python")
    const lines = await highlightCode("print(1)", "py")
    expect(lines).toHaveLength(1)
  })
})
