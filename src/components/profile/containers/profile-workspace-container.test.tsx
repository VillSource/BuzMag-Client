// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ProfileWorkspaceContainer } from "@/components/profile/containers/profile-workspace-container"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

const mockUseProfileQueries = vi.fn()
const mockUseProfileMutations = vi.fn()

vi.mock("@/hooks/use-profile-queries", () => ({
  useProfileQueries: () => mockUseProfileQueries(),
}))

vi.mock("@/hooks/use-profile-mutations", () => ({
  useProfileMutations: () => mockUseProfileMutations(),
}))

function makeViewModel(overrides: Partial<ProfileViewModel> = {}): ProfileViewModel {
  return {
    identity: {
      id: "u-1",
      userName: "arivera",
      firstName: "Alex",
      lastName: "Rivera",
      fullName: "Alex Rivera",
      initials: "AR",
      email: "alex@example.com",
      phoneNumber: "+1 555 0100",
      imageUrl: null,
      isActive: true,
      emailConfirmed: true,
      twoFactorEnabled: false,
      roleLabel: "Admin",
    },
    rawUser: undefined,
    fallbackUser: null,
    tenantStatus: { name: "Acme Tenant", plan: "Enterprise", isActive: true },
    sessions: [
      { id: "s-curr", browser: "Chrome", isCurrentSession: true },
      { id: "s-other", browser: "Safari", isCurrentSession: false },
    ],
    permissions: ["Users.View"],
    erpMock: {
      employment: {
        employeeCode: "EMP-1",
        jobTitle: "Engineer",
        department: "Eng",
        division: "Core",
        legalEntity: "Acme",
        costCenter: "CC-1",
        workLocation: "NYC",
        employmentType: "Full-time",
        workStatus: "Active",
        hireDate: "2023-01-01",
        tenureLabel: "2y",
        directReportsCount: 0,
        manager: { name: "Sam", title: "VP", email: "sam@example.com", initials: "SM" },
      },
      snapshot: {
        leaveBalanceDays: 12,
        pendingApprovalsCount: 1,
        activeTasksCount: 3,
        shiftSchedule: "9-5",
      },
      preferences: {
        timezone: "UTC",
        language: "en-US",
        dateFormat: "YYYY-MM-DD",
        currency: "USD",
        workingHours: "9-5",
      },
      payroll: {
        payGroup: "Monthly",
        payFrequency: "Monthly",
        bankAccountMasked: "****1234",
        taxIdMasked: "***-**-5678",
      },
      emergencyContact: {
        name: "Pat",
        relationship: "Spouse",
        phone: "555-0199",
      },
    },
    isUsingFallbackIdentity: false,
    ...overrides,
  }
}

function makeMutations() {
  return {
    updateProfile: vi.fn().mockResolvedValue(undefined),
    uploadAndSetProfileImage: vi.fn().mockResolvedValue(undefined),
    removeProfileImage: vi.fn().mockResolvedValue(undefined),
    changePassword: vi.fn().mockResolvedValue(undefined),
    revokeSession: vi.fn(),
    revokeAllSessions: vi.fn(),
    isUpdatingProfile: false,
    isUpdatingImage: false,
    isChangingPassword: false,
    isRevokingSession: false,
    isRevokingAll: false,
  }
}

beforeEach(() => {
  mockUseProfileQueries.mockReturnValue({
    viewModel: makeViewModel(),
    isLoadingProfile: false,
    isLoadingSessions: false,
    refetchAll: vi.fn(),
  })
  mockUseProfileMutations.mockReturnValue(makeMutations())
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("ProfileWorkspaceContainer", () => {
  it("renders workspace loading skeleton while loading profile with no fallback user", () => {
    mockUseProfileQueries.mockReturnValue({
      viewModel: makeViewModel({ fallbackUser: null }),
      isLoadingProfile: true,
      isLoadingSessions: false,
      refetchAll: vi.fn(),
    })

    render(<ProfileWorkspaceContainer />)

    expect(screen.getByRole("status", { name: "Loading profile" })).toBeInTheDocument()
  })

  it("renders workspace immediately when fallback user exists during loading", () => {
    mockUseProfileQueries.mockReturnValue({
      viewModel: makeViewModel({
        fallbackUser: {
          id: "u-1",
          name: "Alex Rivera",
          email: "alex@example.com",
          initials: "AR",
          role: "Admin",
        },
      }),
      isLoadingProfile: true,
      isLoadingSessions: false,
      refetchAll: vi.fn(),
    })

    render(<ProfileWorkspaceContainer />)

    expect(screen.getByRole("heading", { level: 1, name: "Alex Rivera" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled()
  })

  it("switches across all sections and handles revoke-all confirmation flow", async () => {
    const user = userEvent.setup()
    const mutations = makeMutations()
    const refetchAll = vi.fn()
    mockUseProfileQueries.mockReturnValue({
      viewModel: makeViewModel(),
      isLoadingProfile: false,
      isLoadingSessions: false,
      refetchAll,
    })
    mockUseProfileMutations.mockReturnValue(mutations)

    render(<ProfileWorkspaceContainer />)

    expect(screen.getByRole("heading", { name: "Public profile" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Refresh" }))
    expect(refetchAll).toHaveBeenCalledTimes(1)

    const sidebar = screen.getByRole("complementary", {
      name: "Profile settings navigation",
    })

    await user.click(within(sidebar).getByRole("button", { name: "Employment & org" }))
    expect(screen.getByRole("heading", { name: "Employment & organization" })).toBeInTheDocument()

    await user.click(within(sidebar).getByRole("button", { name: "Work & preferences" }))
    expect(screen.getByRole("heading", { name: "Work & regional preferences" })).toBeInTheDocument()

    await user.click(within(sidebar).getByRole("button", { name: "Payroll & tax" }))
    expect(screen.getByRole("heading", { name: "Payroll & tax summary" })).toBeInTheDocument()

    await user.click(within(sidebar).getByRole("button", { name: "Password & auth" }))
    expect(screen.getByRole("heading", { name: "Change password" })).toBeInTheDocument()

    await user.click(within(sidebar).getByRole("button", { name: "Tenant & permissions" }))
    expect(screen.getByRole("heading", { name: "Workspace & tenant" })).toBeInTheDocument()

    await user.click(within(sidebar).getByRole("button", { name: "Sessions" }))
    expect(screen.getByRole("heading", { name: "Web sessions" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Revoke other sessions" }))
    const dialog = screen.getByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: "Revoke other sessions" }))

    expect(mutations.revokeAllSessions).toHaveBeenCalledTimes(1)
  })
})
