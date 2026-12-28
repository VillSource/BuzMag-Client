// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  ProfileEmploymentSection,
  ProfilePayrollSection,
  ProfilePreferencesSection,
} from "@/components/profile/profile-erp-sections"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

function makeViewModel(overrides: Partial<ProfileViewModel["erpMock"]> = {}): ProfileViewModel {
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
      roleLabel: "Engineer",
    },
    rawUser: undefined,
    fallbackUser: null,
    tenantStatus: undefined,
    sessions: [],
    permissions: [],
    erpMock: {
      employment: {
        employeeCode: "EMP-204",
        jobTitle: "Senior Engineer",
        department: "Platform",
        division: "Core",
        legalEntity: "Acme Global LLC",
        costCenter: "CC-42",
        workLocation: "Remote - US",
        employmentType: "Full-time",
        workStatus: "Active",
        hireDate: "2022-05-01T00:00:00Z",
        tenureLabel: "3y 7m",
        directReportsCount: 4,
        manager: {
          name: "Jordan Blake",
          title: "Director of Engineering",
          email: "jordan@acme.example",
          initials: "JB",
        },
      },
      snapshot: {
        leaveBalanceDays: 18,
        pendingApprovalsCount: 3,
        activeTasksCount: 9,
        shiftSchedule: "Mon-Fri 9-5",
      },
      preferences: {
        timezone: "America/New_York",
        language: "English (US)",
        dateFormat: "MM/DD/YYYY",
        currency: "USD",
        workingHours: "09:00 - 17:00 EST",
      },
      payroll: {
        payGroup: "US Salaried",
        payFrequency: "Bi-weekly",
        bankAccountMasked: "•••• 8899",
        taxIdMasked: "***-**-1234",
      },
      emergencyContact: {
        name: "Casey Rivera",
        relationship: "Partner",
        phone: "+1 555 0188",
      },
      ...overrides,
    },
    isUsingFallbackIdentity: false,
  }
}

afterEach(() => {
  cleanup()
})

describe("ProfileEmploymentSection", () => {
  it("renders KPI cards, employment details, and manager mailto link", () => {
    render(<ProfileEmploymentSection viewModel={makeViewModel()} />)

    expect(screen.getByRole("heading", { name: "Employment & organization" })).toBeInTheDocument()
    expect(screen.getByText("ERP Preview")).toBeInTheDocument()
    expect(screen.getByText("18 days")).toBeInTheDocument()
    expect(screen.getByText("3")).toBeInTheDocument()
    expect(screen.getByText("9")).toBeInTheDocument()
    expect(screen.getByText("Mon-Fri 9-5")).toBeInTheDocument()
    expect(screen.getByText("EMP-204")).toBeInTheDocument()
    expect(screen.getByText("Senior Engineer")).toBeInTheDocument()
    expect(screen.getByText("Jordan Blake")).toBeInTheDocument()
    expect(screen.getByText("Director of Engineering")).toBeInTheDocument()
    expect(screen.getByText("JB")).toBeInTheDocument()

    const emailLink = screen.getByRole("link", { name: "Email" })
    expect(emailLink).toHaveAttribute("href", "mailto:jordan@acme.example")
  })

  it("handles zero KPI values and invalid hireDate gracefully", () => {
    const vm = makeViewModel()
    vm.erpMock.snapshot = {
      leaveBalanceDays: 0,
      pendingApprovalsCount: 0,
      activeTasksCount: 0,
      shiftSchedule: "",
    }
    vm.erpMock.employment.hireDate = "invalid-date"

    render(<ProfileEmploymentSection viewModel={vm} />)

    expect(screen.getByText("0 days")).toBeInTheDocument()
    expect(screen.getAllByText("0")).toHaveLength(2)
    expect(screen.getByText("— (3y 7m)")).toBeInTheDocument()
    expect(screen.queryByText(/invalid-date/)).not.toBeInTheDocument()
  })
})

describe("ProfilePreferencesSection", () => {
  it("renders regional preferences and emergency contact rows", () => {
    render(<ProfilePreferencesSection viewModel={makeViewModel()} />)

    expect(screen.getByRole("heading", { name: "Work & regional preferences" })).toBeInTheDocument()
    expect(screen.getByText("America/New_York")).toBeInTheDocument()
    expect(screen.getByText("English (US)")).toBeInTheDocument()
    expect(screen.getByText("MM/DD/YYYY")).toBeInTheDocument()
    expect(screen.getByText("USD")).toBeInTheDocument()
    expect(screen.getByText("09:00 - 17:00 EST")).toBeInTheDocument()

    expect(screen.getByRole("heading", { name: "Emergency contact" })).toBeInTheDocument()
    expect(screen.getByText("Casey Rivera")).toBeInTheDocument()
    expect(screen.getByText("Partner")).toBeInTheDocument()
    expect(screen.getByText("+1 555 0188")).toBeInTheDocument()
  })
})

describe("ProfilePayrollSection", () => {
  it("renders masked payroll and tax summary rows", () => {
    render(<ProfilePayrollSection viewModel={makeViewModel()} />)

    expect(screen.getByRole("heading", { name: "Payroll & tax summary" })).toBeInTheDocument()
    expect(screen.getByText("ERP Preview")).toBeInTheDocument()
    expect(screen.getByText("US Salaried")).toBeInTheDocument()
    expect(screen.getByText("Bi-weekly")).toBeInTheDocument()
    expect(screen.getByText("•••• 8899")).toBeInTheDocument()
    expect(screen.getByText("***-**-1234")).toBeInTheDocument()
  })
})
