// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import { WorkerTermsModal } from "@/components/people/workers/worker-terms-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleEngagementCategoryOptions: () => ({
    options: [
      {
        value: "FullTimePermanent",
        label: "Full Time",
        description: null,
        disable: false,
        metadata: {},
      },
    ],
  }),
}))

const worker = {
  referenceId: "wr-1",
  workerCode: "EMP-001",
  fullName: "Jane Doe",
  engagementCategory: "FullTimePermanent",
  expectedEndDate: null,
  noticePeriodDays: 30,
  isPrimaryRelationship: true,
} as WorkRelationshipDetailDto

describe("WorkerTermsModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed or worker is null", () => {
    const { container } = render(
      <WorkerTermsModal
        open={false}
        worker={worker}
        isPending={false}
        onOpenChange={vi.fn()}
        onSave={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("submits updated terms payload and normalizes blank reason to null", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerTermsModal
        open
        worker={worker}
        isPending={false}
        onOpenChange={onOpenChange}
        onSave={onSave}
      />
    )

    const noticeInput = screen.getByRole("spinbutton")
    await user.clear(noticeInput)
    await user.type(noticeInput, "60")
    await user.click(screen.getByRole("button", { name: "Save terms" }))

    expect(onSave).toHaveBeenCalledWith(
      "wr-1",
      expect.objectContaining({
        engagementCategory: "FullTimePermanent",
        noticePeriodDays: 60,
        isPrimaryRelationship: true,
        reason: null,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
