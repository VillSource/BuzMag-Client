// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgUnitsWorkspace } from "@/components/organization/units/org-units-workspace"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-units-hierarchy", () => ({
  useOrgUnitsHierarchyState: () => ({
    viewMode: "tree",
    setViewMode: vi.fn(),
    treeLeRefId: "le-1",
    activeLegalEntityRefId: "le-1",
    setActiveLegalEntityRefId: vi.fn(),
    leOptions: { isLoading: false, options: [{ value: "le-1", label: "Acme" }] },
    keyword: "",
    setKeyword: vi.fn(),
    activeOnly: true,
    setActiveOnly: vi.fn(),
    pageNumber: 1,
    setPageNumber: vi.fn(),
    expandedIds: new Set<string>(),
    setExpandedOverride: vi.fn(),
    filteredTree: [],
    treeQuery: { isLoading: false, isError: false, refetch: vi.fn(), nodes: [] },
    tableQuery: {
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      paged: {
        items: [],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 0,
        hasPrevious: false,
        hasNext: false,
      },
    },
    detailQuery: { data: undefined, isLoading: false, isError: false, refetch: vi.fn() },
    inspectRefId: null,
    setInspectRefId: vi.fn(),
    editRefId: null,
    setEditRefId: vi.fn(),
    createOpen: false,
    setCreateOpen: vi.fn(),
    createParent: null,
    setCreateParent: vi.fn(),
    moveTarget: null,
    setMoveTarget: vi.fn(),
    managerTarget: null,
    setManagerTarget: vi.fn(),
    deleteTarget: null,
    setDeleteTarget: vi.fn(),
    mutations: {
      createUnit: vi.fn(),
      updateUnit: vi.fn(),
      moveUnit: vi.fn(),
      assignManager: vi.fn(),
      activateUnit: vi.fn(),
      deactivateUnit: vi.fn(),
      deleteUnit: vi.fn(),
      isCreating: false,
      isUpdating: false,
      isMoving: false,
      isAssigningManager: false,
      isDeleting: false,
    },
  }),
}))

describe("OrgUnitsWorkspace", () => {
  afterEach(cleanup)

  it("renders workspace header and empty tree state", () => {
    render(<OrgUnitsWorkspace />)
    expect(screen.getByRole("heading", { name: "Organization Units" })).toBeInTheDocument()
    expect(screen.getByText("No organization units found")).toBeInTheDocument()
  })
})
