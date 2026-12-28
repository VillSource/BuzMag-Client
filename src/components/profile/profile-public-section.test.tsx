// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ProfilePublicSection } from "@/components/profile/profile-public-section"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

function makeViewModel(
  identityOverrides: Partial<ProfileViewModel["identity"]> = {}
): ProfileViewModel {
  return {
    identity: {
      id: "user-123",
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
      roleLabel: "Member",
      ...identityOverrides,
    },
    rawUser: undefined,
    fallbackUser: null,
    tenantStatus: undefined,
    sessions: [],
    permissions: [],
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
  }
}

afterEach(() => {
  cleanup()
})

describe("ProfilePublicSection", () => {
  it("renders live profile form with disabled username and verified email badge", () => {
    render(
      <ProfilePublicSection
        viewModel={makeViewModel({ emailConfirmed: true })}
        isSaving={false}
        isUpdatingImage={false}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByRole("heading", { name: "Public profile" })).toBeInTheDocument()
    expect(screen.getByText("Live API")).toBeInTheDocument()
    expect(screen.getByLabelText("Username")).toBeDisabled()
    expect(screen.getByLabelText("Username")).toHaveValue("@arivera")
    expect(screen.getByText("Verified")).toBeInTheDocument()
  })

  it("shows Unverified badge when email is not confirmed", () => {
    render(
      <ProfilePublicSection
        viewModel={makeViewModel({ emailConfirmed: false })}
        isSaving={false}
        isUpdatingImage={false}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByText("Unverified")).toBeInTheDocument()
  })

  it("submits trimmed field values and id when form is saved", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <ProfilePublicSection
        viewModel={makeViewModel()}
        isSaving={false}
        isUpdatingImage={false}
        onSave={onSave}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    const firstName = screen.getByLabelText("First name")
    const phone = screen.getByLabelText("Phone number")
    await user.clear(firstName)
    await user.type(firstName, "  Jordan  ")
    await user.clear(phone)
    await user.type(phone, "  +1 555 9999  ")
    await user.click(screen.getByRole("button", { name: "Update profile" }))

    expect(onSave).toHaveBeenCalledWith({
      id: "user-123",
      firstName: "Jordan",
      lastName: "Rivera",
      phoneNumber: "+1 555 9999",
      email: "alex@example.com",
    })
  })

  it("omits id as undefined when identity id is empty", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <ProfilePublicSection
        viewModel={makeViewModel({ id: "" })}
        isSaving={false}
        isUpdatingImage={false}
        onSave={onSave}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    await user.click(screen.getByRole("button", { name: "Update profile" }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ id: undefined }))
  })

  it("disables submit button and shows Updating text while saving", () => {
    render(
      <ProfilePublicSection
        viewModel={makeViewModel()}
        isSaving
        isUpdatingImage={false}
        onSave={vi.fn().mockResolvedValue(undefined)}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByRole("button", { name: "Updating..." })).toBeDisabled()
  })

  it("does not submit whitespace-only first or last name", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <ProfilePublicSection
        viewModel={makeViewModel()}
        isSaving={false}
        isUpdatingImage={false}
        onSave={onSave}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    const firstName = screen.getByLabelText("First name")
    const lastName = screen.getByLabelText("Last name")
    await user.clear(firstName)
    await user.type(firstName, "   ")
    await user.clear(lastName)
    await user.type(lastName, "   ")
    await user.click(screen.getByRole("button", { name: "Update profile" }))

    expect(onSave).not.toHaveBeenCalled()
  })
})
