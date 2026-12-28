// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  ProfileSettingsRow,
  ProfileSettingsSectionHeader,
} from "@/components/profile/profile-section-header"

afterEach(() => {
  cleanup()
})

describe("ProfileSettingsSectionHeader", () => {
  it("renders title, description, live badge, and action", () => {
    render(
      <ProfileSettingsSectionHeader
        title="Public profile"
        description="Manage your identity."
        dataSource="live"
        action={<button type="button">Edit</button>}
      />
    )

    expect(screen.getByRole("heading", { level: 2, name: "Public profile" })).toBeInTheDocument()
    expect(screen.getByText("Manage your identity.")).toBeInTheDocument()
    expect(screen.getByText("Live API")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument()
  })

  it("renders ERP Preview badge when dataSource is mock", () => {
    render(<ProfileSettingsSectionHeader title="Payroll" dataSource="mock" />)

    expect(screen.getByText("ERP Preview")).toBeInTheDocument()
    expect(screen.queryByText("Live API")).not.toBeInTheDocument()
  })

  it("omits optional description, badge, and action when not provided", () => {
    render(<ProfileSettingsSectionHeader title="Minimal" />)

    expect(screen.getByRole("heading", { level: 2, name: "Minimal" })).toBeInTheDocument()
    expect(screen.queryByText("Live API")).not.toBeInTheDocument()
    expect(screen.queryByText("ERP Preview")).not.toBeInTheDocument()
  })
})

describe("ProfileSettingsRow", () => {
  it("renders label, value, and trailing content", () => {
    render(
      <ProfileSettingsRow label="Email" value="alex@example.com" trailing={<span>Verified</span>} />
    )

    expect(screen.getByText("Email")).toBeInTheDocument()
    expect(screen.getByText("alex@example.com")).toBeInTheDocument()
    expect(screen.getByText("Verified")).toBeInTheDocument()
  })

  it("renders em-dash fallback for empty string, null, and undefined values", () => {
    const { rerender } = render(<ProfileSettingsRow label="Field" value="" />)
    expect(screen.getByText("—")).toBeInTheDocument()

    rerender(<ProfileSettingsRow label="Field" value={null} />)
    expect(screen.getByText("—")).toBeInTheDocument()

    rerender(<ProfileSettingsRow label="Field" value={undefined} />)
    expect(screen.getByText("—")).toBeInTheDocument()
  })

  it("renders numeric zero instead of treating it as missing", () => {
    render(<ProfileSettingsRow label="Direct Reports" value={0} />)

    expect(screen.getByText("0")).toBeInTheDocument()
    expect(screen.queryByText("—")).not.toBeInTheDocument()
  })
})
