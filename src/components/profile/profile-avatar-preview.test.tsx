// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ProfileAvatarPreview } from "@/components/profile/profile-avatar-preview"
import type { ProfileIdentityData } from "@/lib/profile/profile-types"

function makeIdentity(overrides: Partial<ProfileIdentityData> = {}): ProfileIdentityData {
  return {
    id: "u-1",
    userName: "alex",
    firstName: "Alex",
    lastName: "Rivera",
    fullName: "Alex Rivera",
    initials: "AR",
    email: "alex@example.com",
    phoneNumber: "+1 555 0100",
    imageUrl: "https://example.com/avatar.png",
    isActive: true,
    emailConfirmed: true,
    twoFactorEnabled: false,
    roleLabel: "Engineer",
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("ProfileAvatarPreview", () => {
  it("renders identity initials, job title, and employee code", () => {
    render(
      <ProfileAvatarPreview
        identity={makeIdentity()}
        employeeCode="EMP-1042"
        jobTitle="Staff Engineer"
        isUpdatingImage={false}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByText("Profile picture")).toBeInTheDocument()
    expect(screen.getByText("AR")).toBeInTheDocument()
    expect(screen.getByText("Staff Engineer")).toBeInTheDocument()
    expect(screen.getByText("EMP-1042")).toBeInTheDocument()
  })

  it("shows Edit button enabled normally and disabled Saving state while updating", () => {
    const { rerender } = render(
      <ProfileAvatarPreview
        identity={makeIdentity()}
        employeeCode="EMP-1042"
        jobTitle="Staff Engineer"
        isUpdatingImage={false}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled()

    rerender(
      <ProfileAvatarPreview
        identity={makeIdentity()}
        employeeCode="EMP-1042"
        jobTitle="Staff Engineer"
        isUpdatingImage
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled()
  })

  it("opens menu and invokes onRemoveImage when an image exists", async () => {
    const user = userEvent.setup()
    const onRemoveImage = vi.fn().mockResolvedValue(undefined)

    render(
      <ProfileAvatarPreview
        identity={makeIdentity({ imageUrl: "https://example.com/a.png" })}
        employeeCode="EMP-1042"
        jobTitle="Staff Engineer"
        isUpdatingImage={false}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={onRemoveImage}
      />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(await screen.findByRole("menuitem", { name: "Upload a photo..." })).toBeInTheDocument()
    await user.click(await screen.findByRole("menuitem", { name: "Remove photo" }))

    expect(onRemoveImage).toHaveBeenCalledTimes(1)
  })

  it("hides Remove photo option when user has no avatar image", async () => {
    const user = userEvent.setup()

    render(
      <ProfileAvatarPreview
        identity={makeIdentity({ imageUrl: null })}
        employeeCode="EMP-1042"
        jobTitle="Staff Engineer"
        isUpdatingImage={false}
        onUploadImage={vi.fn().mockResolvedValue(undefined)}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(await screen.findByRole("menuitem", { name: "Upload a photo..." })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Remove photo" })).not.toBeInTheDocument()
  })

  it("calls onUploadImage with selected valid image file and clears input value", () => {
    const onUploadImage = vi.fn().mockResolvedValue(undefined)
    const { container } = render(
      <ProfileAvatarPreview
        identity={makeIdentity()}
        employeeCode="EMP-1042"
        jobTitle="Staff Engineer"
        isUpdatingImage={false}
        onUploadImage={onUploadImage}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    const input = container.querySelector('input[type="file"]')
    expect(input).not.toBeNull()
    const file = new File(["img-bytes"], "avatar.png", { type: "image/png" })
    fireEvent.change(input as HTMLInputElement, { target: { files: [file] } })

    expect(onUploadImage).toHaveBeenCalledWith(file)
    expect((input as HTMLInputElement).value).toBe("")
  })

  it("rejects unsupported non-image files selected via the file input", () => {
    const onUploadImage = vi.fn().mockResolvedValue(undefined)
    const { container } = render(
      <ProfileAvatarPreview
        identity={makeIdentity()}
        employeeCode="EMP-1042"
        jobTitle="Staff Engineer"
        isUpdatingImage={false}
        onUploadImage={onUploadImage}
        onRemoveImage={vi.fn().mockResolvedValue(undefined)}
      />
    )

    const input = container.querySelector('input[type="file"]')
    const unsupportedFile = new File(["%PDF-1.4"], "resume.pdf", {
      type: "application/pdf",
    })
    fireEvent.change(input as HTMLInputElement, {
      target: { files: [unsupportedFile] },
    })

    expect(onUploadImage).not.toHaveBeenCalled()
  })
})
