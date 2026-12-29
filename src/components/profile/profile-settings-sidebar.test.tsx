// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ProfileSettingsSidebar,
  ProfileSettingsTopBar,
} from "@/components/profile/profile-settings-sidebar"
import i18n from "@/lib/i18n"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

function makeViewModel(): ProfileViewModel {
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
        employeeCode: "EMP-99",
        jobTitle: "Staff Engineer",
        department: "Core",
        division: "Platform",
        legalEntity: "Acme Inc",
        costCenter: "CC-1",
        workLocation: "NYC",
        employmentType: "Full-time",
        workStatus: "Active",
        hireDate: "2023-01-01",
        tenureLabel: "2y",
        directReportsCount: 0,
        manager: {
          name: "Sam",
          title: "VP",
          email: "sam@example.com",
          initials: "SM",
        },
      },
      snapshot: {
        leaveBalanceDays: 10,
        pendingApprovalsCount: 0,
        activeTasksCount: 1,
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
        bankAccountMasked: "****1111",
        taxIdMasked: "***-**-0000",
      },
      emergencyContact: {
        name: "Pat",
        relationship: "Spouse",
        phone: "555-0101",
      },
    },
    isUsingFallbackIdentity: false,
  }
}

afterEach(() => {
  cleanup()
})

describe("ProfileSettingsTopBar", () => {
  it("renders identity summary and triggers refresh callback", async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn()

    render(
      <ProfileSettingsTopBar
        viewModel={makeViewModel()}
        isRefreshing={false}
        onRefresh={onRefresh}
      />
    )

    expect(screen.getByRole("heading", { level: 1, name: "Alex Rivera" })).toBeInTheDocument()
    expect(screen.getByText("(@arivera)")).toBeInTheDocument()
    expect(screen.getByText("EMP-99")).toBeInTheDocument()
    expect(screen.getByText("Staff Engineer · Core")).toBeInTheDocument()
    expect(screen.getByText("AR")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Refresh" }))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it("disables refresh button when refreshing", () => {
    render(<ProfileSettingsTopBar viewModel={makeViewModel()} isRefreshing onRefresh={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled()
  })
})

describe("ProfileSettingsSidebar", () => {
  it("renders desktop and mobile navigation with active aria-current and handles selection", async () => {
    const user = userEvent.setup()
    const onSelectSection = vi.fn()

    render(<ProfileSettingsSidebar activeSection="sessions" onSelectSection={onSelectSection} />)

    const desktopNav = screen.getByRole("complementary", {
      name: "Profile settings navigation",
    })
    const mobileNav = screen.getByRole("navigation", {
      name: "Profile settings navigation",
    })

    expect(within(desktopNav).getByText("Access")).toBeInTheDocument()
    expect(within(desktopNav).getByRole("button", { name: "Sessions" })).toHaveAttribute(
      "aria-current",
      "page"
    )
    expect(within(desktopNav).getByRole("button", { name: "Public profile" })).not.toHaveAttribute(
      "aria-current"
    )

    await user.click(within(desktopNav).getByRole("button", { name: "Payroll & tax" }))
    expect(onSelectSection).toHaveBeenCalledWith("payroll")

    await user.click(within(mobileNav).getByRole("button", { name: "Password & auth" }))
    expect(onSelectSection).toHaveBeenCalledWith("security")
  })
})

it("updates profile navigation when the language changes", async () => {
  render(<ProfileSettingsSidebar activeSection="security" onSelectSection={vi.fn()} />)
  try {
    await act(() => i18n.changeLanguage("th"))
    expect(screen.getAllByText("รหัสผ่านและการยืนยันตัวตน").length).toBeGreaterThan(0)
  } finally {
    await act(() => i18n.changeLanguage("en"))
  }
})
