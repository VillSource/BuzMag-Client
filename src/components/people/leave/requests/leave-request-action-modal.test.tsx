// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  LeaveRequestActionModal,
  type LeaveActionKind,
} from "@/components/people/leave/requests/leave-request-action-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

describe("LeaveRequestActionModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it.each<[LeaveActionKind, string, string]>([
    ["approve", "Approve Leave Request", "Approve"],
    ["return", "Return Leave Request for Revision", "Return"],
    ["reject", "Reject Leave Request", "Reject"],
    ["cancel", "Cancel Leave Request", "Cancel Request"],
  ])("renders %s metadata correctly", (kind, title, buttonLabel) => {
    render(
      <LeaveRequestActionModal
        open
        kind={kind}
        requestNo="LR-1001"
        isPending={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    )
    expect(screen.getByText(title)).toBeInTheDocument()
    expect(screen.getByText("Request LR-1001")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: buttonLabel })).toBeInTheDocument()
  })

  it("normalizes whitespace-only note to null and closes on success", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LeaveRequestActionModal
        open
        kind="approve"
        requestNo="LR-1002"
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    await user.type(screen.getByPlaceholderText("Add a note or reason..."), "   ")
    await user.click(screen.getByRole("button", { name: "Approve" }))

    expect(onConfirm).toHaveBeenCalledWith(null)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("keeps modal open on rejection and disables confirm while pending", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockRejectedValue(new Error("fail"))
    const onOpenChange = vi.fn()

    const { rerender } = render(
      <LeaveRequestActionModal
        open
        kind="reject"
        requestNo="LR-1003"
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    await user.click(screen.getByRole("button", { name: "Reject" }))
    expect(onOpenChange).not.toHaveBeenCalledWith(false)

    rerender(
      <LeaveRequestActionModal
        open
        kind="reject"
        requestNo="LR-1003"
        isPending
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )
    expect(screen.getByRole("button", { name: /reject/i })).toBeDisabled()
  })
})
