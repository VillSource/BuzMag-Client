// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PersonSensitiveTab } from "@/components/people/persons/person-sensitive-tab"

const mockQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleGenderOptions: () => ({ options: [] }),
  usePeopleIdentificationTypeOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-sensitive", () => ({
  usePeoplePersonSensitiveQuery: (id: string, enabled: boolean) => mockQuery(id, enabled),
  usePeoplePersonSensitiveMutations: () => ({
    isUpdatingSensitive: false,
    isSavingIdentification: false,
    isRemovingIdentification: false,
    isSavingEmergencyContact: false,
    isRemovingEmergencyContact: false,
    updateSensitiveProfile: vi.fn(),
    upsertIdentification: vi.fn(),
    removeIdentification: vi.fn().mockResolvedValue(undefined),
    upsertEmergencyContact: vi.fn(),
    removeEmergencyContact: vi.fn().mockResolvedValue(undefined),
  }),
}))

describe("PersonSensitiveTab", () => {
  beforeEach(() => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      data: {
        sensitiveProfile: {
          identifications: [],
          emergencyContacts: [],
        },
      },
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("gates sensitive data behind Reveal button and fetches only after clicking", async () => {
    const user = userEvent.setup()
    render(<PersonSensitiveTab personRefId="per-1" />)

    expect(mockQuery).toHaveBeenCalledWith("per-1", false)
    expect(screen.getByText("PDPA-Protected Sensitive Profile")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /reveal sensitive profile/i }))
    expect(mockQuery).toHaveBeenCalledWith("per-1", true)
    expect(screen.getByText("Demographics & Personal Contact")).toBeInTheDocument()
  })

  it("shows error state and retries when revealed query fails", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
      data: undefined,
    })

    render(<PersonSensitiveTab personRefId="per-1" />)
    await user.click(screen.getByRole("button", { name: /reveal sensitive profile/i }))

    expect(screen.getByText("Could not load sensitive profile")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})
