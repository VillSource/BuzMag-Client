// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobGradeFormModal } from "@/components/organization/jobs/job-grade-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgJobLevelCategories: () => ({
    items: [{ key: "IC", displayName: "Individual Contributor" }],
  }),
}))

describe("JobGradeFormModal", () => {
  afterEach(cleanup)

  it("submits numeric rankOrder when editing a grade", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    render(
      <JobGradeFormModal
        open
        item={{
          refId: "g-1",
          code: "G5",
          name: "Grade 5",
          intlName: "G5",
          rankOrder: 5,
          isActive: true,
        }}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(
        "g-1",
        expect.objectContaining({ code: "G5", rankOrder: 5 })
      )
    })
  })

  it("rejects negative rank order values", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    render(
      <JobGradeFormModal
        open
        item={{
          refId: "g-1",
          code: "G5",
          name: "Grade 5",
          intlName: "G5",
          rankOrder: -5,
          isActive: true,
        }}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save changes" }))
    expect(onUpdate).not.toHaveBeenCalled()
  })
})
