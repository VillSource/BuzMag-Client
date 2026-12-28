// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PositionAssignmentDto } from "@/api/generated/types/PositionAssignmentDto"
import {
  WorkerEditAssignmentModal,
  WorkerEndAssignmentModal,
} from "@/components/people/workers/worker-position-edit-modals"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleTaxBranchOptions: () => ({ options: [] }),
}))

const assignment = {
  referenceId: "asg-1",
  legalEntityRefId: "le-1",
  positionCode: "ENG-1",
  positionTitle: "Engineer",
  effectiveFrom: "2026-01-01T00:00:00Z",
  effectiveTo: null,
  ftePercentage: 80,
  workLocationTaxBranchRefId: null,
} as PositionAssignmentDto

describe("worker-position-edit-modals", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("submits updated assignment FTE and normalized reason", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerEditAssignmentModal
        open
        assignment={assignment}
        isPending={false}
        onOpenChange={onOpenChange}
        onSave={onSave}
      />
    )

    const fteInput = screen.getByRole("spinbutton")
    await user.clear(fteInput)
    await user.type(fteInput, "100")
    await user.click(screen.getByRole("button", { name: "Save changes" }))

    expect(onSave).toHaveBeenCalledWith(
      "asg-1",
      expect.objectContaining({
        ftePercentage: 100,
        reason: null,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("ends assignment via WorkerEndAssignmentModal", async () => {
    const user = userEvent.setup()
    const onEnd = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerEndAssignmentModal
        open
        assignment={assignment}
        isPending={false}
        onOpenChange={onOpenChange}
        onEnd={onEnd}
      />
    )

    await user.click(screen.getByRole("button", { name: "End assignment" }))
    expect(onEnd).toHaveBeenCalledWith(
      "asg-1",
      expect.objectContaining({
        reason: null,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
