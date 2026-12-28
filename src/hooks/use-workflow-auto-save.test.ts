import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"

const { toastAddSpy } = vi.hoisted(() => ({
  toastAddSpy: vi.fn(),
}))

vi.mock("@/components/ui/toast", () => ({
  toast: { add: toastAddSpy },
}))

import {
  buildHydratedKey,
  mergeSavedDraftModel,
  parseRawWorkflowJson,
} from "@/hooks/use-workflow-auto-save"

function makeModel(
  overrides: Partial<LinkedWorkflowDefinitionModel> = {}
): LinkedWorkflowDefinitionModel {
  return {
    id: "ver-1",
    definitionId: "def-1",
    name: "Approval Flow",
    version: 1,
    isLatest: true,
    isPublished: false,
    root: { type: "Elsa.Flowchart", id: "root", activities: [], connections: [] },
    ...overrides,
  } as LinkedWorkflowDefinitionModel
}

describe("mergeSavedDraftModel", () => {
  it("returns nextModel when isCurrent is true or prev is null", () => {
    const prev = makeModel({ name: "Old Name", version: 1 })
    const next = makeModel({ name: "New Name", version: 2, isPublished: true })

    expect(mergeSavedDraftModel(prev, next, true)).toBe(next)
    expect(mergeSavedDraftModel(null, next, false)).toBe(next)
  })

  it("preserves prev editable body and merges server version metadata when isCurrent is false", () => {
    const prev = makeModel({
      id: "ver-1",
      definitionId: "def-1",
      name: "Unsaved Local Edit",
      version: 1,
      isLatest: false,
      isPublished: true,
    })
    const next = makeModel({
      id: "ver-2",
      definitionId: "def-1",
      name: "Stale Server Save",
      version: 2,
      isLatest: true,
      isPublished: false,
    })
    const prevSnapshot = structuredClone(prev)

    const merged = mergeSavedDraftModel(prev, next, false)

    expect(merged.name).toBe("Unsaved Local Edit")
    expect(merged.id).toBe("ver-2")
    expect(merged.version).toBe(2)
    expect(merged.isLatest).toBe(true)
    expect(merged.isPublished).toBe(false)
    expect(prev).toEqual(prevSnapshot)
  })

  it("falls back to prev metadata fields when nextModel omits them", () => {
    const prev = makeModel({
      id: "ver-1",
      definitionId: "def-1",
      version: 3,
      isLatest: true,
      isPublished: true,
    })
    const partialNext = {
      name: "Partial",
    } as LinkedWorkflowDefinitionModel

    const merged = mergeSavedDraftModel(prev, partialNext, false)
    expect(merged.id).toBe("ver-1")
    expect(merged.definitionId).toBe("def-1")
    expect(merged.version).toBe(3)
    expect(merged.isLatest).toBe(true)
    expect(merged.isPublished).toBe(true)
  })
})

describe("buildHydratedKey", () => {
  it("builds key from id and version and falls back to definitionId when id is nullish", () => {
    expect(buildHydratedKey(makeModel({ id: "ver-5", version: 5 }))).toBe("ver-5:5")
    expect(
      buildHydratedKey(makeModel({ id: undefined, definitionId: "def-9", version: undefined }))
    ).toBe("def-9:")
  })

  it("falls back to definitionId when id is an empty string", () => {
    const key = buildHydratedKey(makeModel({ id: "", definitionId: "def-9", version: 1 }))
    expect(key).toBe("def-9:1")
  })
})

describe("parseRawWorkflowJson", () => {
  const descriptors = new Map<string, ActivityDescriptor>()

  beforeEach(() => {
    toastAddSpy.mockClear()
  })

  it("parses valid workflow JSON, returns graph, and shows success toast", () => {
    const raw = JSON.stringify(makeModel())
    const result = parseRawWorkflowJson(raw, descriptors)

    expect(result).not.toBeNull()
    expect(result?.parsed.definitionId).toBe("def-1")
    expect(result?.nextGraph.rootType).toBe("Elsa.Flowchart")
    expect(toastAddSpy).toHaveBeenCalledWith(expect.objectContaining({ type: "success" }))
  })

  it("returns null and shows error toast for malformed JSON, empty string, or whitespace", () => {
    for (const badJson of ["{not json", "", "   "]) {
      toastAddSpy.mockClear()
      expect(parseRawWorkflowJson(badJson, descriptors)).toBeNull()
      expect(toastAddSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          title: "Invalid workflow JSON",
        })
      )
    }
  })

  it("rejects valid JSON that is null, a primitive, or an array instead of applying an empty graph", () => {
    for (const nonObjectJson of ["null", "42", '"hello"', "true", "[]"]) {
      toastAddSpy.mockClear()
      const result = parseRawWorkflowJson(nonObjectJson, descriptors)
      expect(result).toBeNull()
      expect(toastAddSpy).toHaveBeenCalledWith(expect.objectContaining({ type: "error" }))
    }
  })
})
