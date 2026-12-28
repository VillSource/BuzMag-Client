// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgUnitsHierarchyContent } from "@/components/organization/units/org-units-hierarchy-content"
import type { OrgUnitsHierarchyState } from "@/hooks/use-org-units-hierarchy"

vi.mock("@/components/organization/units/org-units-hierarchy-panes", () => ({
  OrgUnitsTreePane: () => <div data-testid="tree-pane" />,
  OrgUnitsTablePane: () => <div data-testid="table-pane" />,
}))

const baseState = {
  viewMode: "tree",
  treeLeRefId: "le-1",
  treeQuery: { isLoading: false, isError: false, refetch: vi.fn(), nodes: [] },
  tableQuery: { isLoading: false, isError: false, refetch: vi.fn(), paged: { items: [] } },
  leOptions: { isLoading: false, options: [] },
  filteredTree: [],
  expandedIds: new Set<string>(),
} as unknown as OrgUnitsHierarchyState

describe("OrgUnitsHierarchyContent", () => {
  afterEach(cleanup)

  it("renders tree pane or table pane based on viewMode", () => {
    const callbacks = {
      openFullPage: vi.fn(),
      openCreateUnit: vi.fn(),
      toggleExpand: vi.fn(),
      toggleActive: vi.fn(),
    }

    const { rerender } = render(<OrgUnitsHierarchyContent s={baseState} {...callbacks} />)
    expect(screen.getByTestId("tree-pane")).toBeInTheDocument()

    rerender(<OrgUnitsHierarchyContent s={{ ...baseState, viewMode: "table" }} {...callbacks} />)
    expect(screen.getByTestId("table-pane")).toBeInTheDocument()
  })
})
