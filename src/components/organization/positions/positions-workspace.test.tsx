// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PositionsWorkspace } from "@/components/organization/positions/positions-workspace"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({ activeLegalEntityRefId: "all" }),
  resolveRequiredLegalEntityRefId: () => "le-1",
}))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
}))
vi.mock("@/hooks/use-org-positions", () => ({
  useOrgPositionDetailQuery: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgPositionMutations: () => ({
    createPosition: vi.fn(),
    updatePosition: vi.fn(),
    deletePosition: vi.fn(),
    activatePosition: vi.fn(),
    deactivatePosition: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/positions/positions-directory-tab", () => ({
  PositionsDirectoryTab: () => <div data-testid="dir-tab" />,
}))
vi.mock("@/components/organization/positions/positions-vacancy-tab", () => ({
  PositionsVacancyTab: () => <div data-testid="vac-tab" />,
}))

describe("PositionsWorkspace", () => {
  afterEach(cleanup)

  it("switches between Directory and Vacancy tabs", async () => {
    const user = userEvent.setup()
    render(<PositionsWorkspace initialTab="directory" />)

    expect(screen.getByTestId("dir-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: /Vacancy & Capacity/i }))
    expect(screen.getByTestId("vac-tab")).toBeInTheDocument()
  })
})
