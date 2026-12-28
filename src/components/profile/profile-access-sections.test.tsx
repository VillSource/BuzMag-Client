// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ProfilePasswordSecuritySection,
  ProfileWorkspaceAccessSection,
} from "@/components/profile/profile-access-sections"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

function makeViewModel(overrides: Partial<ProfileViewModel> = {}): ProfileViewModel {
  return {
    identity: {
      id: "user-1",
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
    tenantStatus: {
      name: "Acme Corp",
      plan: "Pro",
      isActive: true,
      validUpto: "2027-06-30T00:00:00Z",
    },
    sessions: [],
    permissions: ["Users.View", "Users.Edit", "Billing.Manage"],
    erpMock: {
      employment: {
        employeeCode: "EMP-100",
        jobTitle: "Engineer",
        department: "Product",
        division: "Tech",
        legalEntity: "Acme Inc",
        costCenter: "CC-10",
        workLocation: "NYC",
        employmentType: "Full-time",
        workStatus: "Active",
        hireDate: "2023-01-15",
        tenureLabel: "2y",
        directReportsCount: 0,
        manager: {
          name: "Sam Lee",
          title: "VP",
          email: "sam@example.com",
          initials: "SL",
        },
      },
      snapshot: {
        leaveBalanceDays: 12,
        pendingApprovalsCount: 2,
        activeTasksCount: 5,
        shiftSchedule: "9-5",
      },
      preferences: {
        timezone: "UTC",
        language: "en-US",
        dateFormat: "YYYY-MM-DD",
        currency: "USD",
        workingHours: "09:00-17:00",
      },
      payroll: {
        payGroup: "Monthly",
        payFrequency: "Monthly",
        bankAccountMasked: "****1234",
        taxIdMasked: "***-**-5678",
      },
      emergencyContact: {
        name: "Pat Rivera",
        relationship: "Spouse",
        phone: "+1 555 0199",
      },
    },
    isUsingFallbackIdentity: false,
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("ProfilePasswordSecuritySection", () => {
  it("renders authentication status flags for verified, 2FA disabled, and active account", () => {
    render(
      <ProfilePasswordSecuritySection
        viewModel={makeViewModel()}
        isChangingPassword={false}
        onChangePassword={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByText("Verified")).toBeInTheDocument()
    expect(screen.getByText("Disabled")).toBeInTheDocument()
    expect(screen.getByText("Active")).toBeInTheDocument()
  })

  it("renders Pending, Enabled, and Suspended authentication states", () => {
    const vm = makeViewModel({
      identity: {
        ...makeViewModel().identity,
        emailConfirmed: false,
        twoFactorEnabled: true,
        isActive: false,
      },
    })

    render(
      <ProfilePasswordSecuritySection
        viewModel={vm}
        isChangingPassword={false}
        onChangePassword={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByText("Pending")).toBeInTheDocument()
    expect(screen.getByText("Enabled")).toBeInTheDocument()
    expect(screen.getByText("Suspended")).toBeInTheDocument()
  })

  it("shows validation error and blocks submit when new password confirmation mismatches", async () => {
    const user = userEvent.setup()
    const onChangePassword = vi.fn().mockResolvedValue(undefined)

    render(
      <ProfilePasswordSecuritySection
        viewModel={makeViewModel()}
        isChangingPassword={false}
        onChangePassword={onChangePassword}
      />
    )

    await user.type(screen.getByLabelText("Old password"), "OldPass1!")
    await user.type(screen.getByLabelText("New password"), "NewPass1!")
    await user.type(screen.getByLabelText("Confirm new password"), "Different1!")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(screen.getByText("New password and confirmation do not match.")).toBeInTheDocument()
    expect(onChangePassword).not.toHaveBeenCalled()
  })

  it("submits matching passwords and clears all fields on success", async () => {
    const user = userEvent.setup()
    const onChangePassword = vi.fn().mockResolvedValue(undefined)

    render(
      <ProfilePasswordSecuritySection
        viewModel={makeViewModel()}
        isChangingPassword={false}
        onChangePassword={onChangePassword}
      />
    )

    const oldPw = screen.getByLabelText("Old password")
    const newPw = screen.getByLabelText("New password")
    const confirmPw = screen.getByLabelText("Confirm new password")

    await user.type(oldPw, "OldPass1!")
    await user.type(newPw, "NewPass1!")
    await user.type(confirmPw, "NewPass1!")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(onChangePassword).toHaveBeenCalledWith({
      password: "OldPass1!",
      newPassword: "NewPass1!",
      confirmNewPassword: "NewPass1!",
    })
    expect(oldPw).toHaveValue("")
    expect(newPw).toHaveValue("")
    expect(confirmPw).toHaveValue("")
  })

  it("keeps entered values when onChangePassword rejects", async () => {
    const user = userEvent.setup()
    const onChangePassword = vi.fn().mockRejectedValue(new Error("Invalid password"))

    render(
      <ProfilePasswordSecuritySection
        viewModel={makeViewModel()}
        isChangingPassword={false}
        onChangePassword={onChangePassword}
      />
    )

    const oldPw = screen.getByLabelText("Old password")
    const newPw = screen.getByLabelText("New password")
    const confirmPw = screen.getByLabelText("Confirm new password")

    await user.type(oldPw, "WrongPass1!")
    await user.type(newPw, "NewPass1!")
    await user.type(confirmPw, "NewPass1!")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(onChangePassword).toHaveBeenCalledTimes(1)
    expect(oldPw).toHaveValue("WrongPass1!")
    expect(newPw).toHaveValue("NewPass1!")
    expect(confirmPw).toHaveValue("NewPass1!")
  })

  it("disables submit button while password change is in flight", () => {
    render(
      <ProfilePasswordSecuritySection
        viewModel={makeViewModel()}
        isChangingPassword
        onChangePassword={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByRole("button", { name: "Updating..." })).toBeDisabled()
  })

  it("rejects whitespace-only passwords on submit", async () => {
    const user = userEvent.setup()
    const onChangePassword = vi.fn().mockResolvedValue(undefined)

    render(
      <ProfilePasswordSecuritySection
        viewModel={makeViewModel()}
        isChangingPassword={false}
        onChangePassword={onChangePassword}
      />
    )

    await user.type(screen.getByLabelText("Old password"), "   ")
    await user.type(screen.getByLabelText("New password"), "   ")
    await user.type(screen.getByLabelText("Confirm new password"), "   ")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(onChangePassword).not.toHaveBeenCalled()
  })
})

describe("ProfileWorkspaceAccessSection", () => {
  it("renders tenant details and granted permissions with case-insensitive filter", async () => {
    const user = userEvent.setup()
    render(<ProfileWorkspaceAccessSection viewModel={makeViewModel()} />)

    expect(screen.getByText("Acme Corp")).toBeInTheDocument()
    expect(screen.getByText("Pro")).toBeInTheDocument()
    expect(screen.getByText("Active")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Granted permissions (3)" })).toBeInTheDocument()

    const filterInput = screen.getByPlaceholderText("Filter permissions...")
    await user.type(filterInput, "  users  ")

    expect(screen.getByText("Users.View")).toBeInTheDocument()
    expect(screen.getByText("Users.Edit")).toBeInTheDocument()
    expect(screen.queryByText("Billing.Manage")).not.toBeInTheDocument()
  })

  it("shows empty filter message when no permissions match query", async () => {
    const user = userEvent.setup()
    render(<ProfileWorkspaceAccessSection viewModel={makeViewModel()} />)

    await user.type(screen.getByPlaceholderText("Filter permissions..."), "nonexistent")
    expect(screen.getByText("No permissions match your filter.")).toBeInTheDocument()
  })

  it("shows empty state and hides filter input when permissions array is empty", () => {
    render(<ProfileWorkspaceAccessSection viewModel={makeViewModel({ permissions: [] })} />)

    expect(screen.getByRole("heading", { name: "Granted permissions (0)" })).toBeInTheDocument()
    expect(screen.getByText("No permission claims returned.")).toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Filter permissions...")).not.toBeInTheDocument()
  })

  it("falls back to default tenant labels and Inactive status when appropriate", () => {
    render(
      <ProfileWorkspaceAccessSection
        viewModel={makeViewModel({ tenantStatus: { isActive: false, validUpto: null } })}
      />
    )

    expect(screen.getByText("Northwind Retail")).toBeInTheDocument()
    expect(screen.getByText("Enterprise")).toBeInTheDocument()
    expect(screen.getByText("Inactive")).toBeInTheDocument()
    expect(screen.getByText("—")).toBeInTheDocument()
  })
})
