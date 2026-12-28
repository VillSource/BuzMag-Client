// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import { ShiftFormModal } from "@/components/people/time-attendance/shift-form-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

describe("ShiftFormModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("uppercases code and submits default day shift create payload", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <ShiftFormModal
        open
        shift={null}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("DAY-09"), " day-9 ")
    await user.type(screen.getByPlaceholderText("Standard Day Shift"), " Morning ")
    await user.click(screen.getByRole("button", { name: "Create shift" }))

    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "DAY-9",
        name: "Morning",
        startTime: "09:00:00",
        endTime: "18:00:00",
        breakMinutes: 60,
        expectedWorkMinutes: 480,
        crossesMidnight: false,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("disables code input when editing and updates shift via onUpdate", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const shift = {
      refId: "sh-1",
      code: "NIGHT",
      name: "Night Shift",
      startTime: "22:00:00",
      endTime: "06:00:00",
      breakMinutes: 60,
      expectedWorkMinutes: 420,
      crossesMidnight: true,
      firstHalfEndTime: null,
      secondHalfStartTime: null,
      colorHex: "#0f172a",
    } as ShiftDefinitionDto

    render(
      <ShiftFormModal
        open
        shift={shift}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    expect(screen.getByDisplayValue("NIGHT")).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Save shift" }))
    expect(onUpdate).toHaveBeenCalledWith(
      "sh-1",
      expect.objectContaining({
        name: "Night Shift",
        crossesMidnight: true,
        firstHalfEndTime: null,
        secondHalfStartTime: null,
      })
    )
  })
})
