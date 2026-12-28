import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => {
  const dispose = vi.fn()
  const setCompilerOptions = vi.fn()
  const setDiagnosticsOptions = vi.fn()
  const setEagerModelSync = vi.fn()
  const addExtraLib = vi.fn(() => ({ dispose }))

  class FakeEditorWorker {
    public readonly kind = "editor"
  }
  class FakeJsonWorker {
    public readonly kind = "json"
  }
  class FakeTsWorker {
    public readonly kind = "ts"
  }

  return {
    dispose,
    setCompilerOptions,
    setDiagnosticsOptions,
    setEagerModelSync,
    addExtraLib,
    FakeEditorWorker,
    FakeJsonWorker,
    FakeTsWorker,
  }
})

vi.mock("monaco-editor/editor/editor.api", () => ({
  editor: {},
}))
vi.mock("monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching", () => ({}))
vi.mock("monaco-editor/editor/contrib/comment/browser/comment", () => ({}))
vi.mock("monaco-editor/editor/contrib/contextmenu/browser/contextmenu", () => ({}))
vi.mock("monaco-editor/editor/contrib/hover/browser/hoverContribution", () => ({}))
vi.mock("monaco-editor/editor/contrib/parameterHints/browser/parameterHints", () => ({}))
vi.mock("monaco-editor/editor/contrib/snippet/browser/snippetController2", () => ({}))
vi.mock("monaco-editor/editor/contrib/suggest/browser/suggestController", () => ({}))
vi.mock("monaco-editor/languages/definitions/javascript/register", () => ({}))
vi.mock("monaco-editor/languages/features/json/register", () => ({}))
vi.mock("monaco-editor/languages/features/typescript/register", () => ({
  javascriptDefaults: {
    setCompilerOptions: mocks.setCompilerOptions,
    setDiagnosticsOptions: mocks.setDiagnosticsOptions,
    setEagerModelSync: mocks.setEagerModelSync,
    addExtraLib: mocks.addExtraLib,
  },
  ScriptTarget: { ES2020: 7 },
}))
vi.mock("monaco-editor/editor/editor.worker?worker", () => ({
  default: mocks.FakeEditorWorker,
}))
vi.mock("monaco-editor/languages/features/json/json.worker?worker", () => ({
  default: mocks.FakeJsonWorker,
}))
vi.mock("monaco-editor/languages/features/typescript/ts.worker?worker", () => ({
  default: mocks.FakeTsWorker,
}))

function createFakeDocument() {
  const elementsById = new Map<string, { id: string; textContent: string; className: string }>()
  const headChildren: unknown[] = []
  const bodyChildren: unknown[] = []
  return {
    headChildren,
    bodyChildren,
    getElementById: vi.fn((id: string) => elementsById.get(id) ?? null),
    createElement: vi.fn(() => ({ id: "", textContent: "", className: "" })),
    head: {
      appendChild: vi.fn((el: { id: string; textContent: string; className: string }) => {
        if (el.id) {
          elementsById.set(el.id, el)
        }
        headChildren.push(el)
        return el
      }),
    },
    body: {
      appendChild: vi.fn((el: { id: string; textContent: string; className: string }) => {
        bodyChildren.push(el)
        return el
      }),
    },
  }
}

describe("monaco-setup (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    delete (globalThis as { MonacoEnvironment?: unknown }).MonacoEnvironment
  })

  it("configures MonacoEnvironment workers and javascriptDefaults once", async () => {
    const mod = await import("@/lib/monaco-setup")
    const first = mod.ensureMonacoSetup()
    const second = mod.ensureMonacoSetup()

    expect(first).toBe(second)
    expect(mocks.setCompilerOptions).toHaveBeenCalledTimes(1)
    expect(mocks.setDiagnosticsOptions).toHaveBeenCalledTimes(1)
    expect(mocks.setEagerModelSync).toHaveBeenCalledWith(true)

    const env = (
      globalThis as unknown as {
        MonacoEnvironment: { getWorker: (id: string, label: string) => { kind: string } }
      }
    ).MonacoEnvironment
    expect(env.getWorker("1", "json").kind).toBe("json")
    expect(env.getWorker("2", "typescript").kind).toBe("ts")
    expect(env.getWorker("3", "javascript").kind).toBe("ts")
    expect(env.getWorker("4", "plaintext").kind).toBe("editor")
  })

  it("syncMonacoOverflowTheme is a no-op before overflow node is created", async () => {
    const mod = await import("@/lib/monaco-setup")
    expect(() => mod.syncMonacoOverflowTheme("vs-dark")).not.toThrow()
  })

  it("creates overflow style and node once and updates theme class on subsequent calls", async () => {
    const fakeDoc = createFakeDocument()
    vi.stubGlobal("document", fakeDoc)
    const mod = await import("@/lib/monaco-setup")

    const node1 = mod.getMonacoOverflowWidgetsNode("vs")
    expect(node1.className).toBe("monaco-editor monaco-overflow-root vs")
    expect(fakeDoc.headChildren).toHaveLength(1)
    expect(fakeDoc.bodyChildren).toHaveLength(1)

    const node2 = mod.getMonacoOverflowWidgetsNode("vs-dark")
    expect(node2).toBe(node1)
    expect(node2.className).toBe("monaco-editor monaco-overflow-root vs-dark")
    expect(fakeDoc.headChildren).toHaveLength(1)
    expect(fakeDoc.bodyChildren).toHaveLength(1)

    mod.syncMonacoOverflowTheme("vs")
    expect(node1.className).toBe("monaco-editor monaco-overflow-root vs")
  })

  it("syncMonacoExtraLibs skips unchanged libs, replaces changed libs, and disposes removed libs", async () => {
    const mod = await import("@/lib/monaco-setup")

    mod.syncMonacoExtraLibs(undefined)
    mod.syncMonacoExtraLibs([])
    expect(mocks.addExtraLib).not.toHaveBeenCalled()

    mod.syncMonacoExtraLibs([{ uri: "ts:a.d.ts", content: "declare const a: number;" }])
    expect(mocks.addExtraLib).toHaveBeenCalledTimes(1)
    expect(mocks.dispose).not.toHaveBeenCalled()

    // Same content -> no re-registration
    mod.syncMonacoExtraLibs([{ uri: "ts:a.d.ts", content: "declare const a: number;" }])
    expect(mocks.addExtraLib).toHaveBeenCalledTimes(1)

    // Updated content -> disposes previous and adds new
    mod.syncMonacoExtraLibs([{ uri: "ts:a.d.ts", content: "declare const a: string;" }])
    expect(mocks.dispose).toHaveBeenCalledTimes(1)
    expect(mocks.addExtraLib).toHaveBeenCalledTimes(2)

    // Empty content -> disposes and deletes without adding
    mod.syncMonacoExtraLibs([{ uri: "ts:a.d.ts", content: "" }])
    expect(mocks.dispose).toHaveBeenCalledTimes(2)
    expect(mocks.addExtraLib).toHaveBeenCalledTimes(2)
  })
})
