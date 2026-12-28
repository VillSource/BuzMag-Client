// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ShiftsSchedulesWorkspace } from "@/components/people/time-attendance/shifts-schedules-workspace"

vi.mock("@/components/people/time-attendance/shifts-tab", () => ({
  ShiftsTab: () => <div data-testid="shifts-tab" />,
}))

vi.mock("@/components/people/time-attendance/schedule-templates-tab", () => ({
  ScheduleTemplatesTab: () => <div data-testid="templates-tab" />,
}))

describe("ShiftsSchedulesWorkspace", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders Shift Definitions and switches to Work Schedule Templates tab", async () => {
    const user = userEvent.setup()
    render(<ShiftsSchedulesWorkspace />)

    expect(screen.getByTestId("shifts-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Work Schedule Templates" }))
    expect(screen.getByTestId("templates-tab")).toBeInTheDocument()
  })
})
