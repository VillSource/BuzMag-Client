// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { LeaveTypeFormModal } from "@/components/people/leave/setup/leave-type-form-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

describe("LeaveTypeFormModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("uppercases code and submits trimmed create payload with default switches", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LeaveTypeFormModal
        open
        leaveType={null}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("ANNUAL"), "  sick  ")
    await user.type(screen.getByPlaceholderText("Annual Leave"), "  Sick Leave  ")
    await user.type(screen.getByPlaceholderText("Annual Paid Vacation"), "   ")
    await user.click(screen.getByRole("button", { name: "Create leave type" }))

    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "SICK",
        name: "Sick Leave",
        internationalName: null,
        isPaid: true,
        allowFullDay: true,
        allowHalfDay: true,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("disables code input when editing and ignores whitespace-only name submission", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const lt = {
      refId: "lt-1",
      code: "AL",
      name: "Annual",
      internationalName: "Annual Leave",
      isPaid: true,
      allowFullDay: true,
      allowHalfDay: false,
      allowHour: false,
      countWeeklyOffAsLeave: false,
      countPublicHolidayAsLeave: false,
      requiresAttachment: false,
      allowNegativeBalance: false,
      isCompOff: false,
    } as LeaveTypeDto

    render(
      <LeaveTypeFormModal
        open
        leaveType={lt}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    expect(screen.getByDisplayValue("AL")).toBeDisabled()
    const nameInput = screen.getByDisplayValue("Annual")
    await user.clear(nameInput)
    await user.type(nameInput, "   ")
    await user.click(screen.getByRole("button", { name: "Save leave type" }))
    expect(onUpdate).not.toHaveBeenCalled()
  })
})
