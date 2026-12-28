// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { CostAllocationScheduleDto } from "@/api/generated/types/CostAllocationScheduleDto"
import { WorkerEndCostModal } from "@/components/people/workers/worker-end-cost-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

const schedule = { referenceId: "sch-1" } as CostAllocationScheduleDto

describe("WorkerEndCostModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed or schedule is null", () => {
    const { container, rerender } = render(
      <WorkerEndCostModal
        open={false}
        schedule={schedule}
        isPending={false}
        onOpenChange={vi.fn()}
        onEnd={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(
      <WorkerEndCostModal
        open
        schedule={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onEnd={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("submits end cost schedule payload with normalized null reason", async () => {
    const user = userEvent.setup()
    const onEnd = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerEndCostModal
        open
        schedule={schedule}
        isPending={false}
        onOpenChange={onOpenChange}
        onEnd={onEnd}
      />
    )

    await user.click(screen.getByRole("button", { name: "Close schedule" }))
    expect(onEnd).toHaveBeenCalledWith(
      "sch-1",
      expect.objectContaining({
        reason: null,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
