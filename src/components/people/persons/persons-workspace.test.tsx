// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PersonsWorkspace } from "@/components/people/persons/persons-workspace"

const mockNavigate = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleGenderOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-identity-users", () => ({
  useIdentityUsersQuery: () => ({ paged: { items: [] } }),
}))

vi.mock("@/hooks/use-people-persons", () => ({
  usePeoplePersonsQuery: () => ({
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
  }),
  usePeoplePersonDetailQuery: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  usePeoplePersonMutations: () => ({
    isCreating: false,
    isUpdatingContact: false,
    isChangingName: false,
    isBindingUser: false,
    isDeleting: false,
    createPerson: vi.fn(),
    updateContactProfile: vi.fn(),
    changeLegalName: vi.fn(),
    bindUser: vi.fn(),
    unbindUser: vi.fn(),
    activatePerson: vi.fn(),
    deactivatePerson: vi.fn(),
    deletePerson: vi.fn(),
  }),
}))

describe("PersonsWorkspace", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders Persons header, empty state, and opens Create Person modal", async () => {
    const user = userEvent.setup()
    render(<PersonsWorkspace />)

    expect(screen.getByText("Persons")).toBeInTheDocument()
    expect(screen.getByText("No person profiles found")).toBeInTheDocument()

    await user.click(screen.getAllByRole("button", { name: /add person/i })[0])
    expect(screen.getByText("Create person profile")).toBeInTheDocument()
  })
})
