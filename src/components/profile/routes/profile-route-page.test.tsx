// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ProfileRoutePage } from "@/components/profile/routes/profile-route-page"

vi.mock("@/components/profile/containers/profile-workspace-container", () => ({
  ProfileWorkspaceContainer: () => <div data-testid="profile-workspace" />,
}))

afterEach(() => {
  cleanup()
})

describe("ProfileRoutePage", () => {
  it("renders ProfileWorkspaceContainer", () => {
    render(<ProfileRoutePage />)

    expect(screen.getByTestId("profile-workspace")).toBeInTheDocument()
  })
})
