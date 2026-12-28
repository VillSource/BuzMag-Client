// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SessionRevokeAllModal } from "./session-revoke-all-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

describe("SessionRevokeAllModal", () => {
  it("submits trimmed reason or null when blank", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <SessionRevokeAllModal
        target={{ userId: "u1", userLabel: "Alice" }}
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    await user.type(screen.getByLabelText("Reason (optional)"), "  Compromised token  ")
    await user.click(screen.getByRole("button", { name: "Revoke all" }))
    expect(onConfirm).toHaveBeenCalledWith("u1", "Compromised token")
  })
})
