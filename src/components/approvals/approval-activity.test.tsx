// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, it, vi } from "vitest"
import type { ApprovalLogItemDto } from "@/api/generated/types/ApprovalLogItemDto"
import { TooltipProvider } from "@/components/ui/tooltip"
import "@/lib/i18n"
import { ApprovalActivity } from "./approval-activity"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function renderEvent(date: Date) {
  const log = {
    id: 1,
    sequenceNo: 1,
    eventType: "Submitted",
    actorName: "Sam",
    occurredAtUtc: date.toISOString(),
  } as ApprovalLogItemDto
  render(
    <TooltipProvider>
      <ApprovalActivity logs={[log]} />
    </TooltipProvider>
  )
}

it("shows a relative time today and the full timestamp on hover", async () => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 4, 10, 12, 30))
  const user = userEvent.setup()
  const date = new Date(2026, 4, 10, 12, 25)
  renderEvent(date)
  await user.hover(screen.getByText("5 minutes ago"))
  expect(
    await screen.findByText(
      new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "long" }).format(date)
    )
  ).toBeVisible()
})

it("updates while open and switches to clock time at local midnight", () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 4, 10, 23, 58))
  const date = new Date(2026, 4, 10, 23, 53)
  renderEvent(date)
  expect(screen.getByText("5 minutes ago")).toBeVisible()
  act(() => vi.advanceTimersByTime(60000))
  expect(screen.getByText("6 minutes ago")).toBeVisible()
  act(() => vi.advanceTimersByTime(60000))
  expect(
    screen.getByText(new Intl.DateTimeFormat("en", { timeStyle: "short" }).format(date))
  ).toBeVisible()
})
