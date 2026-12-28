import { describe, expect, it } from "vitest"
import type { OrganizationTreeNodeResponse } from "@/api/generated/types/OrganizationTreeNodeResponse"
import {
  collectSubtreeIds,
  collectTreeNodeIds,
  countTreeNodes,
  filterOrganizationTree,
} from "@/lib/organization/org-tree-helpers"

function makeNode(
  overrides: Partial<OrganizationTreeNodeResponse> & { refId: string; name: string }
): OrganizationTreeNodeResponse {
  return {
    code: overrides.refId.toUpperCase(),
    intlName: null,
    typeName: "Department",
    managerTitle: null,
    managerCode: null,
    children: [],
    ...overrides,
  } as OrganizationTreeNodeResponse
}

const tree: OrganizationTreeNodeResponse[] = [
  makeNode({
    refId: "root",
    name: "HQ",
    children: [
      makeNode({
        refId: "eng",
        name: "Engineering",
        managerTitle: "VP Eng",
        children: [makeNode({ refId: "fe", name: "Frontend" })],
      }),
      makeNode({ refId: "hr", name: "People Ops", intlName: "HR Global" }),
    ],
  }),
]

describe("org-tree-helpers (black-box)", () => {
  it("collectTreeNodeIds gathers every node id recursively", () => {
    expect([...collectTreeNodeIds(tree)]).toEqual(["root", "eng", "fe", "hr"])
    expect(collectTreeNodeIds([]).size).toBe(0)
  })

  it("collectSubtreeIds returns target and descendants, or just target when missing", () => {
    expect([...collectSubtreeIds(tree, "eng")]).toEqual(["eng", "fe"])
    expect([...collectSubtreeIds(tree, "missing")]).toEqual(["missing"])
  })

  it("filterOrganizationTree preserves ancestor chain for matching leaves without mutating source", () => {
    expect(filterOrganizationTree(tree, "   ")).toBe(tree)

    const matched = filterOrganizationTree(tree, "frontend")
    expect(matched).toHaveLength(1)
    expect(matched[0]?.refId).toBe("root")
    expect(matched[0]?.children.map((c) => c.refId)).toEqual(["eng"])
    expect(matched[0]?.children[0]?.children.map((c) => c.refId)).toEqual(["fe"])
    // Original tree intact
    expect(tree[0]?.children).toHaveLength(2)

    expect(filterOrganizationTree(tree, "vp eng")[0]?.children.map((c) => c.refId)).toEqual(["eng"])
    expect(filterOrganizationTree(tree, "hr global")[0]?.children.map((c) => c.refId)).toEqual([
      "hr",
    ])
    expect(filterOrganizationTree(tree, "nonexistent")).toEqual([])
  })

  it("countTreeNodes counts recursively including empty tree", () => {
    expect(countTreeNodes(tree)).toBe(4)
    expect(countTreeNodes([])).toBe(0)
  })

  describe("exception & defect audit (black-box)", () => {
    it("handles cyclic tree references without overflowing the call stack", () => {
      const cyclic = makeNode({ refId: "c1", name: "Cycle" })
      cyclic.children = [cyclic]
      expect(() => collectTreeNodeIds([cyclic])).not.toThrow()
      expect(() => countTreeNodes([cyclic])).not.toThrow()
      expect(() => filterOrganizationTree([cyclic], "cycle")).not.toThrow()
    })

    it("returns empty Set from collectSubtreeIds when target node does not exist in tree", () => {
      expect([...collectSubtreeIds(tree, "does-not-exist")]).toEqual([])
    })
  })
})
