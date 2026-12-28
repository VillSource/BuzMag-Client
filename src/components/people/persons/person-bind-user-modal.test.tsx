// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import { PersonBindUserModal } from "@/components/people/persons/person-bind-user-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-identity-users", () => ({
  useIdentityUsersQuery: () => ({
    paged: {
      items: [{ id: "usr-1", fullName: "Alice User", email: "alice@co.com", userName: "alice" }],
    },
  }),
}))

const person = {
  referenceId: "per-1",
  fullName: "Alice Smith",
} as PersonDetailDto

describe("PersonBindUserModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed or person is null", () => {
    const { container, rerender } = render(
      <PersonBindUserModal
        open={false}
        person={person}
        isPending={false}
        onOpenChange={vi.fn()}
        onBind={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(
      <PersonBindUserModal
        open
        person={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onBind={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("rejects whitespace-only userId and binds trimmed userId with null reason", async () => {
    const user = userEvent.setup()
    const onBind = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <PersonBindUserModal
        open
        person={person}
        isPending={false}
        onOpenChange={onOpenChange}
        onBind={onBind}
      />
    )

    const idInput = screen.getByLabelText("Or enter User ID directly")
    await user.type(idInput, "   ")
    expect(screen.getByRole("button", { name: "Bind user" })).toBeDisabled()

    await user.clear(idInput)
    await user.type(idInput, "  usr-99  ")
    await user.type(screen.getByLabelText("Reason"), "   ")
    await user.click(screen.getByRole("button", { name: "Bind user" }))

    expect(onBind).toHaveBeenCalledWith("per-1", { userId: "usr-99", reason: null })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("disables submit and cancel while pending", () => {
    render(
      <PersonBindUserModal open person={person} isPending onOpenChange={vi.fn()} onBind={vi.fn()} />
    )
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /bind user/i })).toBeDisabled()
  })
})
