// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { UsersListRegion, UsersOverlays } from "./users-workspace-sections"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/admin-console/identity/user-detail-panel", () => ({
  UserDetailPanel: () => <div data-testid="user-detail-panel" />,
}))

afterEach(() => {
  cleanup()
})

describe("UsersListRegion", () => {
  it("renders loading, error with retry, and empty with Add user action", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onOpenCreate = vi.fn()

    const { rerender } = render(
      <UsersListRegion
        isLoading
        isError={false}
        users={[]}
        onRetry={onRetry}
        onOpenCreate={onOpenCreate}
        onSelectUser={vi.fn()}
        onToggleStatus={vi.fn()}
        onConfirmEmail={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )
    expect(screen.getByRole("status", { name: "Loading list" })).toBeInTheDocument()

    rerender(
      <UsersListRegion
        isLoading={false}
        isError
        users={[]}
        onRetry={onRetry}
        onOpenCreate={onOpenCreate}
        onSelectUser={vi.fn()}
        onToggleStatus={vi.fn()}
        onConfirmEmail={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(
      <UsersListRegion
        isLoading={false}
        isError={false}
        users={[]}
        onRetry={onRetry}
        onOpenCreate={onOpenCreate}
        onSelectUser={vi.fn()}
        onToggleStatus={vi.fn()}
        onConfirmEmail={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: "Add user" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })
})

describe("UsersOverlays", () => {
  it("renders delete dialog when deleteTarget is set", () => {
    const mutations = {
      isRegistering: false,
      isTogglingStatus: false,
      isConfirmingEmail: false,
      isAssigningRoles: false,
      isDeletingUser: false,
      registerUser: vi.fn(),
      toggleUserStatus: vi.fn(),
      confirmUserEmail: vi.fn(),
      assignUserRoles: vi.fn(),
    } as unknown as Parameters<typeof UsersOverlays>[0]["mutations"]

    render(
      <UsersOverlays
        createOpen={false}
        selectedUser={null}
        deleteTarget={{
          id: "u1",
          firstName: "Alice",
          lastName: "Smith",
          fullName: "Alice Smith",
          userName: "alice",
          email: "a@example.com",
          phoneNumber: null,
          isActive: true,
          emailConfirmed: true,
          twoFactorEnabled: false,
          imageUrl: null,
          initials: "AS",
        }}
        mutations={mutations}
        onCreateOpenChange={vi.fn()}
        onCloseDetail={vi.fn()}
        onRequestDelete={vi.fn()}
        onCancelDelete={vi.fn()}
        onConfirmDelete={vi.fn()}
      />
    )
    expect(screen.getByText("Delete user?")).toBeInTheDocument()
  })
})
