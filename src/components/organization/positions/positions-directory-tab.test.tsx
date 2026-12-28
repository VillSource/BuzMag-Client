// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PositionsDirectoryTab } from "@/components/organization/positions/positions-directory-tab"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(v: T) => v }))
vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
  useOrgUnitOptions: () => ({ options: [] }),
  useOrgJobOptions: () => ({ options: [] }),
  useOrgJobGradeOptions: () => ({ options: [] }),
}))
vi.mock("@/hooks/use-org-positions", () => ({
  useOrgPositionsQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [
        {
          refId: "p-1",
          code: "POS-1",
          title: "Backend Eng",
          intlTitle: "BE",
          legalEntityName: "Acme",
          jobCode: "SWE",
          jobGradeCode: "G5",
          headcount: 2,
          isLeadership: false,
          isActive: true,
        },
      ],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
  }),
}))

describe("PositionsDirectoryTab", () => {
  afterEach(cleanup)

  it("reports totalCount and renders directory table rows", () => {
    const onCountChange = vi.fn()
    render(
      <PositionsDirectoryTab
        onCountChange={onCountChange}
        onInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onOpenCreate={vi.fn()}
        onDelete={vi.fn()}
        mutations={{
          createPosition: vi.fn(),
          updatePosition: vi.fn(),
          deletePosition: vi.fn(),
          activatePosition: vi.fn(),
          deactivatePosition: vi.fn(),
          isCreating: false,
          isUpdating: false,
          isDeleting: false,
        }}
      />
    )

    expect(onCountChange).toHaveBeenCalledWith(1)
    expect(screen.getByText("Backend Eng")).toBeInTheDocument()
  })
})
