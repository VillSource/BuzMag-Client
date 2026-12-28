// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { useTreeMock, useUnitsMock, useDetailMock, useMutationsMock } = vi.hoisted(() => ({
  useTreeMock: vi.fn(),
  useUnitsMock: vi.fn(),
  useDetailMock: vi.fn(),
  useMutationsMock: vi.fn(),
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
  resolveRequiredLegalEntityRefId: (_active: string, options: Array<{ value: string }>) =>
    options[0]?.value ?? "",
}))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [{ value: "le-1", label: "Acme" }] }),
}))
vi.mock("@/hooks/use-org-units", () => ({
  useOrgTreeQuery: useTreeMock,
  useOrgUnitsQuery: useUnitsMock,
  useOrgUnitDetailQuery: useDetailMock,
  useOrgUnitMutations: useMutationsMock,
}))

import { useOrgUnitsHierarchyState } from "@/hooks/use-org-units-hierarchy"

describe("useOrgUnitsHierarchyState", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useTreeMock.mockReset().mockReturnValue({
      nodes: [
        {
          refId: "root",
          code: "ROOT",
          name: "Root",
          children: [{ refId: "child", code: "ENG", name: "Engineering", children: [] }],
        },
      ],
    })
    useUnitsMock.mockReset().mockReturnValue({ paged: { items: [], totalCount: 0 } })
    useDetailMock.mockReset().mockReturnValue({ data: undefined })
    useMutationsMock.mockReset().mockReturnValue({})
  })

  afterEach(() => {
    cleanup()
  })

  it("derives treeLeRefId, expandedIds, and prefers editRefId over inspectRefId for detail query", () => {
    const { result } = renderHook(() => useOrgUnitsHierarchyState())

    expect(result.current.treeLeRefId).toBe("le-1")
    expect(result.current.viewMode).toBe("tree")
    expect(result.current.expandedIds.has("root")).toBe(true)
    expect(result.current.expandedIds.has("child")).toBe(true)

    act(() => {
      result.current.setInspectRefId("inspect-1")
    })
    expect(useDetailMock).toHaveBeenLastCalledWith("inspect-1")

    act(() => {
      result.current.setEditRefId("edit-2")
    })
    expect(useDetailMock).toHaveBeenLastCalledWith("edit-2")

    act(() => {
      result.current.setExpandedOverride(new Set(["root"]))
    })
    expect(Array.from(result.current.expandedIds)).toEqual(["root"])
  })

  it("debounces keyword before passing to table query and filters tree", () => {
    const { result } = renderHook(() => useOrgUnitsHierarchyState())

    act(() => {
      result.current.setKeyword("Engineering")
    })
    expect(useUnitsMock).toHaveBeenLastCalledWith(expect.objectContaining({ keyword: "" }))

    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(useUnitsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ keyword: "Engineering" })
    )
    expect(result.current.filteredTree).toHaveLength(1)
  })
})
