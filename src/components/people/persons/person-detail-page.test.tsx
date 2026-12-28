// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PersonDetailPage } from "@/components/people/persons/person-detail-page"

const mockNavigate = vi.fn()
const mockDeletePerson = vi.fn().mockResolvedValue(undefined)

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-identity-users", () => ({
  useIdentityUsersQuery: () => ({ paged: { items: [] } }),
}))

vi.mock("@/hooks/use-people-persons", () => ({
  usePeoplePersonDetailQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    data: {
      referenceId: "per-1",
      title: "Ms.",
      fullName: "Jane Doe",
      internationalTitle: "Ms.",
      internationalFullName: "Jane Doe",
      primaryWorkEmail: "jane@co.com",
      userId: "usr-1",
      isActive: true,
      createdOnUtc: "2026-01-01T00:00:00Z",
      nameHistory: [],
    },
  }),
  usePeoplePersonMutations: () => ({
    isUpdatingContact: false,
    isChangingName: false,
    isBindingUser: false,
    isDeleting: false,
    updateContactProfile: vi.fn(),
    changeLegalName: vi.fn(),
    bindUser: vi.fn(),
    unbindUser: vi.fn(),
    activatePerson: vi.fn(),
    deactivatePerson: vi.fn(),
    deletePerson: mockDeletePerson,
  }),
}))

vi.mock("@/components/people/persons/person-workforce-tab", () => ({
  PersonWorkforceTab: () => <div data-testid="wf" />,
}))

vi.mock("@/components/people/persons/person-sensitive-tab", () => ({
  PersonSensitiveTab: () => <div data-testid="sens" />,
}))

describe("PersonDetailPage", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("navigates back to persons list and displays bound user badge", async () => {
    const user = userEvent.setup()
    render(<PersonDetailPage refId="per-1" />)

    expect(screen.getByText("User bound")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /back to persons/i }))
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/people/persons" })
  })

  it("confirms deletion and navigates back to /people/persons", async () => {
    const user = userEvent.setup()
    render(<PersonDetailPage refId="per-1" />)

    await user.click(screen.getByRole("button", { name: /^delete$/i }))
    expect(screen.getByText("Delete person profile?")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /^delete$/i }))
    expect(mockDeletePerson).toHaveBeenCalledWith("per-1")
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/people/persons" })
  })
})
